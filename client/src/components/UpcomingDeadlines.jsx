import {
  STATUS_TONES,
  formatDate,
  getDeadlineBadgeText,
} from '../utils/applicationHelpers';

/**
 * Lists applications with deadlines falling within the next 7 days.
 */
export default function UpcomingDeadlines({ deadlines, loading, onEdit }) {
  return (
    <section className="panel deadlines-panel" aria-label="Upcoming deadlines in next 7 days">
      <div className="panel-header">
        <div>
          <h2>Upcoming Deadlines</h2>
          <p className="panel-subtitle">Due within the next 7 days</p>
        </div>
        <span className="count-badge">{loading ? '…' : deadlines.length}</span>
      </div>

      {loading ? (
        <p className="muted">Checking upcoming deadlines...</p>
      ) : deadlines.length === 0 ? (
        <p className="empty-inline">
          No deadlines in the next 7 days. You&apos;re all caught up.
        </p>
      ) : (
        <ul className="deadline-list">
          {deadlines.map((app) => (
            <li key={app.id} className="deadline-item">
              <div className="deadline-info">
                <button
                  type="button"
                  className="deadline-title-btn"
                  onClick={() => onEdit(app)}
                >
                  <strong>{app.company}</strong> — {app.role}
                </button>
                <span className={`status-pill ${STATUS_TONES[app.status] || ''}`}>
                  {app.status}
                </span>
              </div>
              <div className="deadline-meta">
                <span className="urgency-chip">{getDeadlineBadgeText(app.deadline)}</span>
                <span className="muted">{formatDate(app.deadline)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
