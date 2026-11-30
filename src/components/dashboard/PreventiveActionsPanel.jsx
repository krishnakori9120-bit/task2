import { ShieldCheck, CheckCircle2 } from 'lucide-react';
import { getStatusStyle } from '../../utils/badgeStyles';

export default function PreventiveActionsPanel({
  clusters,
  onMarkAction,
  updatingClusterId = null,
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Recommended Preventive Actions
          </h2>
          <p className="text-xs text-slate-500">
            Proactive fixes to stop repeated grievances at the source
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5" />
          Prevention Queue
        </span>
      </div>

      {clusters.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
          No preventive actions match your search filter.
        </div>
      ) : (
        <div className="space-y-3">
          {clusters.map((cluster) => {
            const isCompleted = cluster.actionStatus === 'Completed';
            const isUpdating = updatingClusterId === cluster.id;
            return (
              <div
                key={cluster.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      {cluster.id}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusStyle(
                        cluster.actionStatus
                      )}`}
                    >
                      {cluster.actionStatus}
                    </span>
                    <span className="text-xs text-slate-500">
                      Owner:{' '}
                      <strong className="text-slate-700">{cluster.owner}</strong>
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900">
                    {cluster.preventiveAction}
                  </p>
                </div>

                {onMarkAction && (
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => onMarkAction(cluster.id)}
                    className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                      isCompleted
                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isUpdating
                      ? 'Saving...'
                      : isCompleted
                        ? 'Completed'
                        : 'Mark Complete'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
