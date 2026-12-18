export const APPLICATION_STATUSES = [
  'Wishlist',
  'Applied',
  'OA',
  'Interview',
  'Offer',
  'Rejected',
];

export const STATUS_TONES = {
  Wishlist: 'tone-slate',
  Applied: 'tone-blue',
  OA: 'tone-amber',
  Interview: 'tone-purple',
  Offer: 'tone-green',
  Rejected: 'tone-red',
};

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest added' },
  { value: 'deadline_asc', label: 'Deadline (soonest first)' },
  { value: 'deadline_desc', label: 'Deadline (latest first)' },
  { value: 'oldest', label: 'Oldest added' },
];

/**
 * Formats ISO date strings in UTC so date-only values like 2026-12-18T00:00:00Z
 * do not shift a day earlier in negative-offset browser timezones.
 */
export function formatDate(isoValue) {
  if (!isoValue) return '—';
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function toDateInputValue(isoValue) {
  if (!isoValue) return '';
  return String(isoValue).slice(0, 10);
}

/**
 * Computes whole UTC day difference from today for deadline urgency labels.
 */
export function getDeadlineBadgeText(isoValue) {
  if (!isoValue) return '';
  const target = new Date(isoValue);
  if (Number.isNaN(target.getTime())) return '';

  const todayUtc = new Date();
  todayUtc.setUTCHours(0, 0, 0, 0);

  const targetUtc = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate())
  );
  const diffDays = Math.round((targetUtc - todayUtc) / (24 * 60 * 60 * 1000));

  if (diffDays === 0) return 'Due today';
  if (diffDays === 1) return 'Due tomorrow';
  if (diffDays > 1) return `In ${diffDays} days`;
  return `${Math.abs(diffDays)}d overdue`;
}

/**
 * Returns a normalized http/https URL or null so unsafe schemes like javascript:
 * can never be rendered into anchor href attributes.
 */
export function getSafeExternalUrl(rawValue) {
  const trimmed = (rawValue || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

export function validateApplicationForm(form) {
  const errors = {};
  const company = (form.company || '').trim();
  const role = (form.role || '').trim();
  const link = (form.link || '').trim();
  const notes = (form.notes || '').trim();

  if (!company) {
    errors.company = 'Company is required';
  } else if (company.length > 120) {
    errors.company = 'Company cannot exceed 120 characters';
  }

  if (!role) {
    errors.role = 'Role is required';
  } else if (role.length > 120) {
    errors.role = 'Role cannot exceed 120 characters';
  }

  if (link && !getSafeExternalUrl(link)) {
    errors.link = 'Please enter a valid http:// or https:// URL';
  }

  if (form.status && !APPLICATION_STATUSES.includes(form.status)) {
    errors.status = 'Please choose a valid status';
  }

  if (form.appliedDate && Number.isNaN(new Date(form.appliedDate).getTime())) {
    errors.appliedDate = 'Please enter a valid applied date';
  }

  if (form.deadline && Number.isNaN(new Date(form.deadline).getTime())) {
    errors.deadline = 'Please enter a valid deadline date';
  }

  if (notes.length > 2000) {
    errors.notes = 'Notes cannot exceed 2000 characters';
  }

  return errors;
}
