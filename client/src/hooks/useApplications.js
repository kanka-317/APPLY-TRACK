import { useCallback, useEffect, useRef, useState } from 'react';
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

  // Request sequence guards prevent stale slow responses from overwriting newer filters/search
  const listReqIdRef = useRef(0);
  const statsReqIdRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadList = useCallback(async () => {
    const reqId = ++listReqIdRef.current;
    setLoading(true);
    setError('');
    try {
      const items = await fetchApplications({
        status: statusFilter,
        search: debouncedSearch,
        sort: sortBy,
      });
      if (reqId === listReqIdRef.current) {
        setApplications(items);
      }
    } catch (err) {
      if (reqId === listReqIdRef.current) {
        const normalized = err.normalized || extractApiError(err);
        setError(normalized.message);
      }
    } finally {
      if (reqId === listReqIdRef.current) {
        setLoading(false);
      }
    }
  }, [statusFilter, debouncedSearch, sortBy]);

  const loadStats = useCallback(async () => {
    const reqId = ++statsReqIdRef.current;
    setStatsLoading(true);
    try {
      const summary = await fetchApplicationStats();
      if (reqId === statsReqIdRef.current) {
        setStats(summary);
      }
    } catch (err) {
      if (reqId === statsReqIdRef.current) {
        const normalized = err.normalized || extractApiError(err);
        setError((prev) => prev || normalized.message);
      }
    } finally {
      if (reqId === statsReqIdRef.current) {
        setStatsLoading(false);
      }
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

      const previousStatus = existing.status;
      setActionError('');
      setUpdatingId(id);

      setApplications((prev) =>
        prev
          .map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
          .filter((item) => statusFilter === 'All' || item.status === statusFilter)
      );

      try {
        await updateApplication(id, { status: nextStatus });
        await loadStats();
      } catch (err) {
        // Restore only this item so concurrent status updates on other cards aren't clobbered
        if (statusFilter === 'All') {
          setApplications((prev) =>
            prev.map((item) =>
              item.id === id ? { ...item, status: previousStatus } : item
            )
          );
        } else {
          await loadList();
        }
        const normalized = err.normalized || extractApiError(err);
        setActionError(normalized.message);
      } finally {
        setUpdatingId(null);
      }
    },
    [applications, statusFilter, loadList, loadStats]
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
