import { AppError } from '../utils/AppError.js';
import { serializeCluster, serializeGrievance } from '../utils/firestoreSerializers.js';

export async function getAnalyticsSummary(db) {
  try {
    const [grievancesSnap, clustersSnap] = await Promise.all([
      db.collection('grievances').orderBy('createdAt', 'desc').limit(500).get(),
      db.collection('clusters').orderBy('occurrenceCount', 'desc').limit(200).get(),
    ]);

    const grievances = grievancesSnap.docs.map(serializeGrievance);
    const clusters = clustersSnap.docs.map(serializeCluster);

    const total = grievances.length;
    const resolved = grievances.filter((g) => g.status === 'Resolved').length;
    const rejected = grievances.filter((g) => g.status === 'Rejected').length;
    const inProgress = grievances.filter((g) =>
      ['In Progress', 'Under Review', 'Action Assigned'].includes(g.status)
    ).length;
    const pending = total - resolved - rejected;
    const highPriority = grievances.filter((g) => g.severity === 'High').length;

    const deptMap = new Map();
    const categoryMap = new Map();
    const severityCounts = { High: 0, Medium: 0, Low: 0 };
    const trendMap = new Map();

    for (const item of grievances) {
      const dept = item.department || 'General';
      const deptEntry = deptMap.get(dept) ?? {
        department: dept,
        total: 0,
        pending: 0,
        resolved: 0,
      };
      deptEntry.total += 1;
      if (item.status === 'Resolved') deptEntry.resolved += 1;
      else deptEntry.pending += 1;
      deptMap.set(dept, deptEntry);

      const cat = item.category || 'General';
      categoryMap.set(cat, (categoryMap.get(cat) ?? 0) + 1);

      if (severityCounts[item.severity] !== undefined) {
        severityCounts[item.severity] += 1;
      }

      if (item.createdAt) {
        const day = item.createdAt.slice(0, 10);
        const dayEntry = trendMap.get(day) ?? { date: day, submitted: 0, resolved: 0 };
        dayEntry.submitted += 1;
        if (item.status === 'Resolved') dayEntry.resolved += 1;
        trendMap.set(day, dayEntry);
      }
    }

    let preventiveActionsTotal = 0;
    let preventiveActionsCompleted = 0;
    for (const cluster of clusters) {
      const actions = cluster.preventiveActions ?? [];
      preventiveActionsTotal += actions.length;
      preventiveActionsCompleted += actions.filter(
        (a) => a.status === 'Completed'
      ).length;
    }

    const completionRate =
      preventiveActionsTotal > 0
        ? Math.round((preventiveActionsCompleted / preventiveActionsTotal) * 100)
        : 0;

    return {
      totals: {
        total,
        pending,
        inProgress,
        resolved,
        rejected,
        highPriority,
        repeatClusters: clusters.length,
        preventiveActionsTotal,
        preventiveActionsCompleted,
        completionRate,
      },
      byDepartment: Array.from(deptMap.values()).sort(
        (a, b) => b.total - a.total
      ),
      byCategory: Array.from(categoryMap.entries())
        .map(([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count),
      bySeverity: severityCounts,
      resolutionTrends: Array.from(trendMap.values()).sort((a, b) =>
        a.date.localeCompare(b.date)
      ),
    };
  } catch {
    throw new AppError(
      503,
      'DATABASE_QUERY_FAILED',
      'Unable to compute analytics summary from Firestore.'
    );
  }
}
