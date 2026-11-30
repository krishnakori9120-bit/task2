import { Repeat, Lightbulb, ArrowUpRight } from 'lucide-react';
import { getSeverityStyle } from '../../utils/badgeStyles';

export default function RepeatClustersPanel({ clusters, onSelectCluster }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Detected Repeated Complaint Clusters
          </h2>
          <p className="text-xs text-slate-500">
            Grouped recurring issues with suspected root causes
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
          <Repeat className="h-3.5 w-3.5 text-indigo-600" />
          {clusters.length} active {clusters.length === 1 ? 'cluster' : 'clusters'}
        </span>
      </div>

      {clusters.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
          No repeat clusters match your search filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {clusters.map((cluster) => (
            <article
              key={cluster.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition-colors hover:border-indigo-200 hover:bg-white"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-indigo-600">
                    {cluster.id} • {cluster.category}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getSeverityStyle(
                      cluster.severity
                    )}`}
                  >
                    {cluster.severity} Priority
                  </span>
                </div>

                <h3 className="mt-2 text-sm font-semibold text-slate-900">
                  {cluster.title}
                </h3>

                <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                    Possible Root Cause ({cluster.confidence}% confidence)
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {cluster.rootCause}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 text-xs">
                <div className="flex items-center gap-3 text-slate-600">
                  <span>
                    <strong className="text-slate-900">
                      {cluster.occurrences}
                    </strong>{' '}
                    reports
                  </span>
                  <span className="text-slate-300">|</span>
                  <span>{cluster.trend}</span>
                </div>

                {onSelectCluster && (
                  <button
                    type="button"
                    onClick={() => onSelectCluster(cluster)}
                    className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    View Plan
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
