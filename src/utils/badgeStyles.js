// Shared style mappings for severity and status badges so components stay consistent.

export const SEVERITY_STYLES = {
  High: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
  Medium: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  Low: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
};

export const STATUS_STYLES = {
  'Repeated Pattern': 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200',
  'Under Review': 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  'Action Assigned': 'bg-sky-50 text-sky-700 ring-1 ring-sky-200',
  Resolved: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
  Recommended: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200',
  'In Review': 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  Planned: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  'In Progress': 'bg-sky-50 text-sky-700 ring-1 ring-sky-200',
};

const DEFAULT_BADGE = 'bg-slate-100 text-slate-700 ring-1 ring-slate-200';

export function getSeverityStyle(severity) {
  return SEVERITY_STYLES[severity] ?? DEFAULT_BADGE;
}

export function getStatusStyle(status) {
  return STATUS_STYLES[status] ?? DEFAULT_BADGE;
}
