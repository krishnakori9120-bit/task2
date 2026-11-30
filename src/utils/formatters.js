export function formatReporterName(reporter) {
  if (!reporter) return 'Anonymous';
  if (typeof reporter === 'string') return reporter;
  if (typeof reporter === 'object' && reporter.displayName) {
    return reporter.displayName;
  }
  return 'Anonymous';
}

export function formatTimestamp(value) {
  if (!value) return 'Just now';
  // Keep already-formatted mock timestamps intact, format ISO strings cleanly
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value)) {
    return value;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
