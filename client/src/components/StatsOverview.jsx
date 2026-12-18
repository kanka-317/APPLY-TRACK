import { APPLICATION_STATUSES, STATUS_TONES } from '../utils/applicationHelpers';

/**
 * Displays total applications and clickable per-status count cards.
 * Clicking a status card toggles filtering by that status.
 */
export default function StatsOverview({
  stats,
  loading,
  activeStatus,
  onSelectStatus,
}) {
  const counts = stats?.countsByStatus || {};

  return (
    <section className="stats-section" aria-label="Application status summary">
      <button
        type="button"
        className={`stat-card stat-total ${activeStatus === 'All' ? 'is-active' : ''}`}
        onClick={() => onSelectStatus('All')}
      >
        <span className="stat-label">Total</span>
        <strong className="stat-value">{loading ? '—' : stats.total ?? 0}</strong>
      </button>

      {APPLICATION_STATUSES.map((status) => {
        const isActive = activeStatus === status;
        return (
          <button
            key={status}
            type="button"
            className={`stat-card ${STATUS_TONES[status]} ${isActive ? 'is-active' : ''}`}
            onClick={() => onSelectStatus(isActive ? 'All' : status)}
          >
            <span className="stat-label">{status}</span>
            <strong className="stat-value">
              {loading ? '—' : counts[status] ?? 0}
            </strong>
          </button>
        );
      })}
    </section>
  );
}
