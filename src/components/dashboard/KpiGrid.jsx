import { AlertTriangle, Inbox, Lightbulb, ShieldCheck } from 'lucide-react';

export default function KpiGrid({ grievances, clusters, dataSource = 'demo' }) {
  const totalGrievances = grievances.length;
  const repeatClustersCount = clusters.length;
  const highSeverityClusters = clusters.filter(
    (cluster) => cluster.severity === 'High'
  ).length;
  const avgConfidence =
    clusters.length > 0
      ? Math.round(
          clusters.reduce((sum, cluster) => sum + (cluster.confidence ?? 0), 0) /
            clusters.length
        )
      : 0;
  const pendingActions = clusters.filter(
    (cluster) => cluster.actionStatus !== 'Completed'
  ).length;

  const cards = [
    {
      label: 'Tracked Grievances',
      value: totalGrievances,
      helper:
        dataSource === 'api'
          ? 'Loaded from Firestore'
          : 'Sample incoming complaints',
      icon: Inbox,
      accent: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Repeat Clusters Detected',
      value: repeatClustersCount,
      helper: `${highSeverityClusters} high-priority patterns`,
      icon: AlertTriangle,
      accent: 'bg-rose-50 text-rose-600',
    },
    {
      label: 'Root Causes Identified',
      value: clusters.length,
      helper:
        clusters.length > 0
          ? `Avg. ${avgConfidence}% pattern confidence`
          : 'No active clusters',
      icon: Lightbulb,
      accent: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Preventive Actions',
      value: pendingActions,
      helper: 'Ready for team execution',
      icon: ShieldCheck,
      accent: 'bg-emerald-50 text-emerald-600',
    },
  ];

  return (
    <section
      aria-label="Key metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition-shadow hover:shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                  {card.label}
                </p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  {card.value}
                </p>
              </div>
              <div className={`rounded-xl p-2.5 ${card.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">{card.helper}</p>
          </div>
        );
      })}
    </section>
  );
}
