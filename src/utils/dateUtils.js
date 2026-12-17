const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Returns a YYYY-MM-DD string offset by `offsetDays` from `baseDate`.
 */
export function daysFromDate(offsetDays = 0, baseDate = new Date()) {
  const date = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD string into a local midnight Date.
 */
export function parseISODate(isoDate) {
  if (!isoDate) return null;
  const [year, month, day] = isoDate.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Returns full days overdue (0 if not overdue).
 */
export function getDaysOverdue(dueDate, returnedAt = null, referenceDate = new Date()) {
  if (!dueDate) return 0;
  const due = parseISODate(dueDate);
  const compare = returnedAt
    ? parseISODate(returnedAt)
    : new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const diff = Math.floor((compare - due) / MS_PER_DAY);
  return diff > 0 ? diff : 0;
}

/**
 * Calculates late fee at $1.50 per overdue day.
 */
export function calculateLateFee(dueDate, returnedAt = null, dailyRate = 1.5, referenceDate = new Date()) {
  const days = getDaysOverdue(dueDate, returnedAt, referenceDate);
  return Number((days * dailyRate).toFixed(2));
}

export function formatDisplayDate(isoDate) {
  if (!isoDate) return '—';
  const date = parseISODate(isoDate);
  if (!date || Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
