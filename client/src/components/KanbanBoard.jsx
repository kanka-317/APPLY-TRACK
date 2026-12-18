import { useState } from 'react';
import {
  APPLICATION_STATUSES,
  STATUS_TONES,
  formatDate,
  getSafeExternalUrl,
} from '../utils/applicationHelpers';

/**
 * Kanban-style board grouped by status. Supports both HTML5 drag-and-drop
 * across columns and an accessible per-card status dropdown for touch/keyboard users.
 */
export default function KanbanBoard({
  applications,
  updatingId,
  onStatusChange,
  onEdit,
  onDelete,
}) {
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverStatus, setDragOverStatus] = useState(null);

  const grouped = APPLICATION_STATUSES.reduce((acc, status) => {
    acc[status] = [];
    return acc;
  }, {});

  for (const app of applications) {
    if (grouped[app.status]) {
      grouped[app.status].push(app);
    }
  }

  function handleDragStart(event, appId) {
    setDraggedId(appId);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', appId);
  }

  function handleDragOver(event, status) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (dragOverStatus !== status) {
      setDragOverStatus(status);
    }
  }

  function handleDrop(event, targetStatus) {
    event.preventDefault();
    const appId = event.dataTransfer.getData('text/plain') || draggedId;
    setDraggedId(null);
    setDragOverStatus(null);

    if (appId) {
      onStatusChange(appId, targetStatus);
    }
  }

  function handleDragEnd() {
    setDraggedId(null);
    setDragOverStatus(null);
  }

  return (
    <div className="kanban-board" role="region" aria-label="Applications Kanban board">
      {APPLICATION_STATUSES.map((status) => {
        const columnItems = grouped[status];
        const isDropTarget = dragOverStatus === status;

        return (
          <div
            key={status}
            className={`kanban-column ${isDropTarget ? 'is-drop-target' : ''}`}
            onDragOver={(e) => handleDragOver(e, status)}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) {
                setDragOverStatus(null);
              }
            }}
            onDrop={(e) => handleDrop(e, status)}
          >
            <div className="kanban-col-header">
              <span className={`status-pill ${STATUS_TONES[status]}`}>{status}</span>
              <span className="count-badge">{columnItems.length}</span>
            </div>

            <div className="kanban-cards">
              {columnItems.length === 0 ? (
                <p className="kanban-empty">No {status.toLowerCase()} apps</p>
              ) : (
                columnItems.map((app) => {
                  const safeLink = getSafeExternalUrl(app.link);
                  return (
                  <article
                    key={app.id}
                    className={`kanban-card ${draggedId === app.id ? 'is-dragging' : ''}`}
                    draggable={updatingId !== app.id}
                    onDragStart={(e) => handleDragStart(e, app.id)}
                    onDragEnd={handleDragEnd}
                  >
                    <div className="kanban-card-top">
                      <div>
                        <h3>{app.company}</h3>
                        <p className="role-text">{app.role}</p>
                      </div>
                      {safeLink && (
                        <a
                          href={safeLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="job-link"
                          aria-label={`Open job link for ${app.company}`}
                        >
                          ↗
                        </a>
                      )}
                    </div>

                    {app.deadline && (
                      <p className="kanban-date">
                        <strong>Deadline:</strong> {formatDate(app.deadline)}
                      </p>
                    )}

                    {app.notes && <p className="kanban-notes">{app.notes}</p>}

                    <div className="kanban-card-actions">
                      <select
                        aria-label={`Move ${app.company} ${app.role} to status`}
                        className="status-select-compact"
                        value={app.status}
                        disabled={updatingId === app.id}
                        onChange={(e) => onStatusChange(app.id, e.target.value)}
                      >
                        {APPLICATION_STATUSES.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>

                      <div className="card-btn-group">
                        <button
                          type="button"
                          className="btn-secondary btn-xs"
                          onClick={() => onEdit(app)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-danger-ghost btn-xs"
                          onClick={() => onDelete(app)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
