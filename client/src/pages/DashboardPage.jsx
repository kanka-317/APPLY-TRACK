import { useState } from 'react';
import ApplicationList from '../components/ApplicationList';
import ApplicationModal from '../components/ApplicationModal';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import FilterBar from '../components/FilterBar';
import KanbanBoard from '../components/KanbanBoard';
import StatsOverview from '../components/StatsOverview';
import UpcomingDeadlines from '../components/UpcomingDeadlines';
import { useApplications } from '../hooks/useApplications';
import { useAuth } from '../hooks/useAuth';

export default function DashboardPage() {
  const { user } = useAuth();
  const {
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
  } = useApplications();

  const [viewMode, setViewMode] = useState('list');
  const [modalState, setModalState] = useState({ open: false, application: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  function openAddModal() {
    setModalState({ open: true, application: null });
  }

  function openEditModal(application) {
    setModalState({ open: true, application });
  }

  function closeFormModal() {
    setModalState({ open: false, application: null });
  }

  async function handleSaveApplication(payload) {
    if (modalState.application) {
      await editApplication(modalState.application.id, payload);
    } else {
      await addApplication(payload);
    }
  }

  return (
    <div className="dashboard-shell">
      <div className="page-header">
        <div>
          <h1>Application Tracker</h1>
          <p className="page-subtitle">
            Welcome back, {user?.name}. Track roles, deadlines, and interview progress.
          </p>
        </div>
        <button type="button" className="btn-primary btn-inline" onClick={openAddModal}>
          + Add Application
        </button>
      </div>

      <StatsOverview
        stats={stats}
        loading={statsLoading}
        activeStatus={statusFilter}
        onSelectStatus={setStatusFilter}
      />

      <UpcomingDeadlines
        deadlines={stats.upcomingDeadlines}
        loading={statsLoading}
        onEdit={openEditModal}
      />

      <section className="panel applications-panel" aria-label="Applications workspace">
        <div className="panel-header">
          <div>
            <h2>Your Applications</h2>
            <p className="panel-subtitle">
              {loading
                ? 'Refreshing list...'
                : `${applications.length} ${applications.length === 1 ? 'application' : 'applications'} shown`}
            </p>
          </div>
        </div>

        <FilterBar
          searchInput={searchInput}
          onSearchChange={setSearchInput}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
          sortBy={sortBy}
          onSortChange={setSortBy}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={clearFilters}
        />

        {actionError && (
          <div className="alert-error" role="alert">
            <span>{actionError}</span>
            <button
              type="button"
              className="btn-link-inline"
              onClick={() => setActionError('')}
            >
              Dismiss
            </button>
          </div>
        )}

        {error ? (
          <div className="empty-state error-state" role="alert">
            <h3>Could not load applications</h3>
            <p className="muted">{error}</p>
            <button type="button" className="btn-secondary" onClick={refresh}>
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="empty-state" role="status" aria-live="polite">
            <div className="spinner" aria-hidden="true" />
            <p className="muted">Loading your applications...</p>
          </div>
        ) : applications.length === 0 ? (
          <div className="empty-state">
            {hasActiveFilters ? (
              <>
                <h3>No matching applications</h3>
                <p className="muted">
                  Try adjusting your search query, status filter, or sorting.
                </p>
                <button type="button" className="btn-secondary" onClick={clearFilters}>
                  Clear filters
                </button>
              </>
            ) : (
              <>
                <h3>No applications yet</h3>
                <p className="muted">
                  Add your first job or internship application to start tracking deadlines.
                </p>
                <button
                  type="button"
                  className="btn-primary btn-inline"
                  onClick={openAddModal}
                >
                  + Add your first application
                </button>
              </>
            )}
          </div>
        ) : viewMode === 'board' ? (
          <KanbanBoard
            applications={applications}
            updatingId={updatingId}
            onStatusChange={changeStatus}
            onEdit={openEditModal}
            onDelete={setDeleteTarget}
          />
        ) : (
          <ApplicationList
            applications={applications}
            updatingId={updatingId}
            onStatusChange={changeStatus}
            onEdit={openEditModal}
            onDelete={setDeleteTarget}
          />
        )}
      </section>

      {modalState.open && (
        <ApplicationModal
          application={modalState.application}
          onClose={closeFormModal}
          onSave={handleSaveApplication}
        />
      )}

      {deleteTarget && (
        <ConfirmDeleteModal
          application={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={removeApplication}
        />
      )}
    </div>
  );
}
