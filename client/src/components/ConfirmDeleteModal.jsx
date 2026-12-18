import { useState } from 'react';
import { extractApiError } from '../services/api';
import Modal from './Modal';

/**
 * Confirmation dialog before permanently deleting an application.
 */
export default function ConfirmDeleteModal({ application, onClose, onConfirm }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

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
    <Modal
      title="Delete Application"
      titleId="delete-modal-title"
      busy={deleting}
      compact
      onClose={onClose}
    >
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
    </Modal>
  );
}
