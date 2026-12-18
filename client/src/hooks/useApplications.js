import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '../services/api';
import {
  createApplication,
  deleteApplication,
  fetchApplications,
  fetchApplicationStats,
  updateApplication,
} from '../services/applicationService';
import { APPLICATION_STATUSES } from '../utils/applicationHelpers';

const EMPTY_COUNTS = APPLICATION_STATUSES.reduce((acc, status) => {
  acc[status] = 0;
  return acc;
}, {});

/**
 * Coordinates applications list/board data, dashboard stats, debounced search,
 * filters/sorting, and CRUD mutations with optimistic status updates.
 */
export function useApplications() {
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    countsByStatus: EMPTY_COUNTS,
    upcomingDeadlines: [],
  });

  const [statusFilter, setStatusFilter] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  // Debounce search input so rapid typing does not fire an API call on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const items = await fetchApplications({
        status: statusFilter,
        search: debouncedSearch,
        sort: sortBy,
      });
      setApplications(items);
    } catch (err) {
      const normalized = err.normalized || extractApiError(err);
      setError(normalized.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch, sortBy]);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const summary = await fetchApplicationStats();
      setStats(summary);
    } catch (err) {
      const normalized = err.normalized || extractApiError(err);
      setError((prev) => prev || normalized.message);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const refresh = useCallback(async () => {
    await Promise.all([loadList(), loadStats()]);
  }, [loadList, loadStats]);

  const addApplication = useCallback(
    async (payload) => {
      setActionError('');
      const created = await createApplication(payload);
      await refresh();
      return created;
    },
    [refresh]
  );

  const editApplication = useCallback(
    async (id, payload) => {
      setActionError('');
      const updated = await updateApplication(id, payload);
      await refresh();
      return updated;
    },
    [refresh]
  );

  const changeStatus = useCallback(
    async (id, nextStatus) => {
      const existing = applications.find((item) => item.id === id);
      if (!existing || existing.status === nextStatus) return;

      setActionError('');
      setUpdatingId(id);

      // Optimistically reflect the status change right away on list rows and Kanban columns
      const snapshot = applications;
      setApplications((prev) =>
        prev
          .map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
          .filter((item) => statusFilter === 'All' || item.status === statusFilter)
      );

      try {
        await updateApplication(id, { status: nextStatus });
        await loadStats();
      } catch (err) {
        // Revert optimistic update if the server request failed
        setApplications(snapshot);
        const normalized = err.normalized || extractApiError(err);
        setActionError(normalized.message);
      } finally {
        setUpdatingId(null);
      }
    },
    [applications, statusFilter, loadStats]
  );

  const removeApplication = useCallback(
    async (id) => {
      setActionError('');
      await deleteApplication(id);
      await refresh();
    },
    [refresh]
  );

  const clearFilters = useCallback(() => {
    setStatusFilter('All');
    setSearchInput('');
    setDebouncedSearch('');
    setSortBy('newest');
  }, []);

  const hasActiveFilters =
    statusFilter !== 'All' || Boolean(debouncedSearch) || sortBy !== 'newest';

  return {
    applications,
    stats,
    statusFilter,
    setStatusFilter,
    searchInput,
    setSearchInput,
    sortBy,
    setSortBy,
    loading,
    statsLoading,
    error,
    actionError,
    setActionError,
    updatingId,
    hasActiveFilters,
    clearFilters,
    refresh,
    addApplication,
    editApplication,
    changeStatus,
    removeApplication,
  };
}
