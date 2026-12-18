import { useEffect, useState } from 'react';
import { extractApiError } from '../services/api';
import {
  APPLICATION_STATUSES,
  toDateInputValue,
  validateApplicationForm,
} from '../utils/applicationHelpers';

function getInitialForm(application) {
  if (!application) {
    return {
      company: '',
      role: '',
      link: '',
      status: 'Applied',
      appliedDate: '',
      deadline: '',
      notes: '',
    };
  }

  return {
    company: application.company || '',
    role: application.role || '',
    link: application.link || '',
    status: application.status || 'Wishlist',
    appliedDate: toDateInputValue(application.appliedDate),
    deadline: toDateInputValue(application.deadline),
    notes: application.notes || '',
  };
}

/**
 * Reusable modal form for adding a new application or editing an existing one.
 */
export default function ApplicationModal({ application, onClose, onSave }) {
  const isEditing = Boolean(application);
  const [form, setForm] = useState(() => getInitialForm(application));
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    if (serverError) setServerError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = validateApplicationForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setServerError('');
    try {
      await onSave({
        company: form.company.trim(),
        role: form.role.trim(),
        link: form.link.trim() || null,
        status: form.status,
        appliedDate: form.appliedDate || null,
        deadline: form.deadline || null,
        notes: form.notes.trim(),
      });
      onClose();
    } catch (error) {
      const normalized = error.normalized || extractApiError(error);
      if (Object.keys(normalized.fieldErrors).length > 0) {
        setFieldErrors((prev) => ({ ...prev, ...normalized.fieldErrors }));
      }
      setServerError(normalized.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-modal-title"
      >
        <div className="modal-header">
          <h2 id="app-modal-title">
            {isEditing ? 'Edit Application' : 'Add Application'}
          </h2>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        {serverError && (
          <div className="alert-error" role="alert">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="modal-form" noValidate>
          <div className="form-row">
            <div className="form-field">
              <label htmlFor="app-company">Company *</label>
              <input
                id="app-company"
                name="company"
                type="text"
                placeholder="e.g. Stripe"
                value={form.company}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.company)}
                disabled={submitting}
              />
              {fieldErrors.company && (
                <p className="field-error">{fieldErrors.company}</p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="app-role">Role *</label>
              <input
                id="app-role"
                name="role"
                type="text"
                placeholder="e.g. SWE Intern"
                value={form.role}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.role)}
                disabled={submitting}
              />
              {fieldErrors.role && <p className="field-error">{fieldErrors.role}</p>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="app-status">Status</label>
              <select
                id="app-status"
                name="status"
                value={form.status}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.status)}
                disabled={submitting}
              >
                {APPLICATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
              {fieldErrors.status && (
                <p className="field-error">{fieldErrors.status}</p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="app-link">Job Posting Link</label>
              <input
                id="app-link"
                name="link"
                type="url"
                placeholder="https://company.com/careers/..."
                value={form.link}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.link)}
                disabled={submitting}
              />
              {fieldErrors.link && <p className="field-error">{fieldErrors.link}</p>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="app-appliedDate">Applied Date</label>
              <input
                id="app-appliedDate"
                name="appliedDate"
                type="date"
                value={form.appliedDate}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.appliedDate)}
                disabled={submitting}
              />
              {fieldErrors.appliedDate && (
                <p className="field-error">{fieldErrors.appliedDate}</p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="app-deadline">Deadline</label>
              <input
                id="app-deadline"
                name="deadline"
                type="date"
                value={form.deadline}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.deadline)}
                disabled={submitting}
              />
              {fieldErrors.deadline && (
                <p className="field-error">{fieldErrors.deadline}</p>
              )}
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="app-notes">Notes</label>
            <textarea
              id="app-notes"
              name="notes"
              rows={3}
              placeholder="Referral contact, OA topics, interview prep notes..."
              value={form.notes}
              onChange={handleChange}
              aria-invalid={Boolean(fieldErrors.notes)}
              disabled={submitting}
            />
            {fieldErrors.notes && <p className="field-error">{fieldErrors.notes}</p>}
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary btn-inline" disabled={submitting}>
              {submitting
                ? isEditing
                  ? 'Saving...'
                  : 'Adding...'
                : isEditing
                  ? 'Save changes'
                  : 'Add application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
