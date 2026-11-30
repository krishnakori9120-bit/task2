import { useMemo, useState } from 'react';
import { BarChart3, Sparkles, Send } from 'lucide-react';

export default function AnalyticsPanel({
  analytics,
  grievances,
  clusters,
  dataSource,
  onAskInsights,
}) {
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [insightResult, setInsightResult] = useState(null);
  const [insightError, setInsightError] = useState('');

  const computed = useMemo(() => {
    if (analytics) return analytics;

    const total = grievances.length;
    const resolved = grievances.filter((g) => g.status === 'Resolved').length;
    const rejected = grievances.filter((g) => g.status === 'Rejected').length;
    const inProgress = grievances.filter((g) =>
      ['In Progress', 'Under Review', 'Action Assigned'].includes(g.status)
    ).length;
    const pending = total - resolved - rejected;
    const highPriority = grievances.filter((g) => g.severity === 'High').length;

    const deptMap = new Map();
    for (const g of grievances) {
      const dept = g.department || 'General';
      const cur = deptMap.get(dept) ?? {
        department: dept,
        total: 0,
        resolved: 0,
        pending: 0,
      };
      cur.total += 1;
      if (g.status === 'Resolved') cur.resolved += 1;
      else cur.pending += 1;
      deptMap.set(dept, cur);
    }

    const totalActions = clusters.length;
    const completedActions = clusters.filter(
      (c) => c.actionStatus === 'Completed'
    ).length;

    return {
      totals: {
        total,
        pending,
        inProgress,
        resolved,
        rejected,
        highPriority,
        repeatClusters: clusters.length,
        preventiveActionsTotal: totalActions,
        preventiveActionsCompleted: completedActions,
        completionRate:
          totalActions > 0
            ? Math.round((completedActions / totalActions) * 100)
            : 0,
      },
      byDepartment: Array.from(deptMap.values()),
    };
  }, [analytics, grievances, clusters]);

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!onAskInsights || question.trim().length < 3) return;
    setAsking(true);
    setInsightError('');
    try {
      const res = await onAskInsights(question.trim());
      setInsightResult(res);
    } catch (err) {
      setInsightError(err?.message || 'Unable to generate AI insights.');
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Operations Analytics
            </h2>
            <p className="text-xs text-slate-500">
              {dataSource === 'api'
                ? 'Live metrics aggregated from Cloud Firestore'
                : 'Preview metrics computed from local sample data'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
            <BarChart3 className="h-3.5 w-3.5" />
            Action Completion: {computed.totals.completionRate}%
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Total Complaints</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {computed.totals.total}
            </p>
          </div>
          <div className="rounded-xl bg-amber-50 p-3.5">
            <p className="text-xs text-amber-700">Pending</p>
            <p className="mt-1 text-2xl font-bold text-amber-900">
              {computed.totals.pending}
            </p>
          </div>
          <div className="rounded-xl bg-sky-50 p-3.5">
            <p className="text-xs text-sky-700">In Progress</p>
            <p className="mt-1 text-2xl font-bold text-sky-900">
              {computed.totals.inProgress ?? 0}
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3.5">
            <p className="text-xs text-emerald-700">Resolved</p>
            <p className="mt-1 text-2xl font-bold text-emerald-900">
              {computed.totals.resolved}
            </p>
          </div>
          <div className="rounded-xl bg-rose-50 p-3.5">
            <p className="text-xs text-rose-700">Rejected</p>
            <p className="mt-1 text-2xl font-bold text-rose-900">
              {computed.totals.rejected ?? 0}
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Department Distribution
          </h3>
          {computed.byDepartment.length === 0 ? (
            <p className="text-xs text-slate-500">No department data yet.</p>
          ) : (
            computed.byDepartment.map((dept) => {
              const pct =
                computed.totals.total > 0
                  ? Math.round((dept.total / computed.totals.total) * 100)
                  : 0;
              return (
                <div key={dept.department} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      {dept.department}
                    </span>
                    <span className="text-slate-500">
                      {dept.total} total ({dept.resolved} resolved)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Natural Language Admin AI Insights */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Ask Gemini AI Operational Insights
          </h2>
        </div>

        <form onSubmit={handleAsk} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g., Which department has the fastest-growing repeat complaints?"
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={asking || dataSource !== 'api'}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            {asking ? 'Generating...' : 'Ask AI'}
          </button>
        </form>

        {dataSource !== 'api' && (
          <p className="mt-2 text-xs text-slate-500">
            AI insights require live backend &amp; Gemini API configuration.
          </p>
        )}

        {insightError && (
          <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            {insightError}
          </p>
        )}

        {insightResult && (
          <div className="mt-4 space-y-2 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 text-xs text-slate-700">
            <p className="text-sm font-semibold text-slate-900">
              {insightResult.answer}
            </p>
            {insightResult.recommendedFocus && (
              <p>
                <strong>Recommended Focus:</strong>{' '}
                {insightResult.recommendedFocus}
              </p>
            )}
            <p className="italic text-amber-800">{insightResult.caveats}</p>
          </div>
        )}
      </section>
    </div>
  );
}
