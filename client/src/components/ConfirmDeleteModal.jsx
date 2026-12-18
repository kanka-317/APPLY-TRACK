import { useEffect, useState } from 'react';
import { extractApiError } from '../services/api';

/**
 * Confirmation dialog before permanently deleting an application.
 */
export default function ConfirmDeleteModal({ application, onClose, onConfirm }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape' && !deleting) {
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, deleting]);

  async function handleConfirm() {
    setDeleting(true);
    setError('');
    try {
      await onConfirm(application.id);
      onClose();
    } catch (err) {
      const normalized = err.normalized || extractApiError(err);
      setError(normalized.message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !deleting) onClose();
      }}
    >
      <div
        className="modal-card modal-card-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
      >
        <div className="modal-header">
          <h2 id="delete-modal-title">Delete Application</h2>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={deleting}
            aria-label="Close confirmation dialog"
          >
            ×
          </button>
        </div>

        <p className="confirm-copy">
          Are you sure you want to delete{' '}
          <strong>
            {application.company} — {application.role}
          </strong>
          ? This action cannot be undone.
        </p>

        {error && (
          <div className="alert-error" role="alert">
            {error}
          </div>
        )}

        <div className="modal-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            disabled={deleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={handleConfirm}
            disabled={deleting}
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}
