/**
 * Validates that registration_end > registration_start,
 * late_fee_end >= registration_end, exam_start > late_fee_end.
 * Returns an error string or null.
 */
function validateEventDates({ registration_start, registration_end, late_fee_end, exam_start, exam_end }) {
  const s = new Date(registration_start);
  const e = new Date(registration_end);
  const l = new Date(late_fee_end);
  const xs = new Date(exam_start);
  const xe = new Date(exam_end);

  if (e <= s) return 'registration_end must be after registration_start';
  if (l < e)  return 'late_fee_end must be >= registration_end';
  if (xs <= l) return 'exam_start must be after late_fee_end';
  if (xe < xs) return 'exam_end must be >= exam_start';
  return null;
}

/**
 * Strips extra whitespace and returns a clean string.
 */
function sanitiseString(str) {
  if (typeof str !== 'string') return str;
  return str.trim().replace(/\s+/g, ' ');
}

/**
 * Normalises a subject short_code for header matching.
 */
function normaliseCode(str) {
  if (!str) return '';
  return String(str).toUpperCase().replace(/[\s\-_]/g, '');
}

module.exports = { validateEventDates, sanitiseString, normaliseCode };
