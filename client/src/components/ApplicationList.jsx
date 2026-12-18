import {
  APPLICATION_STATUSES,
  STATUS_TONES,
  formatDate,
  getSafeExternalUrl,
} from '../utils/applicationHelpers';

/**
 * Responsive applications list: tabular rows on desktop, stacked cards on mobile.
 */
export default function ApplicationList({
  applications,
  updatingId,
  onStatusChange,
  onEdit,
  onDelete,
}) {
  return (
    <div className="table-wrap">
      <table className="apps-table">
        <thead>
          <tr>
            <th>Company &amp; Role</th>
            <th>Status</th>
            <th>Applied</th>
            <th>Deadline</th>
            <th>Notes</th>
            <th className="actions-col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {applications.map((app) => {
            const safeLink = getSafeExternalUrl(app.link);
            return (
              <tr key={app.id}>
                <td data-label="Role">
                  <div className="company-cell">
                    <strong>{app.company}</strong>
                    <span className="role-text">{app.role}</span>
                    {safeLink && (
                      <a
                        href={safeLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="job-link"
                      >
                        Job link ↗
                      </a>
                    )}
                  </div>
                </td>
              <td data-label="Status">
                <select
                  aria-label={`Status for ${app.company} ${app.role}`}
                  className={`status-select ${STATUS_TONES[app.status] || ''}`}
                  value={app.status}
                  disabled={updatingId === app.id}
                  onChange={(e) => onStatusChange(app.id, e.target.value)}
                >
                  {APPLICATION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </td>
              <td data-label="Applied">{formatDate(app.appliedDate)}</td>
              <td data-label="Deadline">{formatDate(app.deadline)}</td>
              <td data-label="Notes" className="notes-cell">
                {app.notes ? (
                  <span className="notes-preview" title={app.notes}>
                    {app.notes}
                  </span>
                ) : (
                  <span className="muted">—</span>
                )}
              </td>
              <td data-label="Actions" className="actions-cell">
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() => onEdit(app)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="btn-danger-ghost btn-sm"
                  onClick={() => onDelete(app)}
                >
                  Delete
                </button>
              </td>
            </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
