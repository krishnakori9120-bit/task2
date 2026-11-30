export function toIsoString(value) {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value.toDate === 'function') {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return null;
}

export function serializeGrievance(doc) {
  const data = typeof doc.data === 'function' ? doc.data() : doc;
  const createdAt = toIsoString(data.createdAt);
  const updatedAt = toIsoString(data.updatedAt);

  return {
    id: doc.id,
    complaintCode: data.complaintCode ?? doc.id,
    title: data.title ?? '',
    description: data.description ?? '',
    // Frontend compatibility alias used by GrievanceList and GrievanceDetailModal
    summary: data.title || data.description || '',
    department: data.department ?? 'General',
    category: data.category ?? 'General',
    location: data.location ?? 'Unspecified',
    coordinates: data.coordinates ?? null,
    reporter: {
      displayName: data.reporter?.displayName ?? 'Anonymous',
      channel: data.reporter?.channel ?? 'Web',
    },
    reporterUid: data.reporterUid ?? null,
    severity: data.severity ?? 'Medium',
    status: data.status ?? 'New',
    assignedOfficer: data.assignedOfficer ?? null,
    adminRemark: data.adminRemark ?? '',
    attachment: data.attachment ?? null,
    clusterId: data.clusterId ?? null,
    aiAnalysis: data.aiAnalysis ?? null,
    statusHistory: Array.isArray(data.statusHistory) ? data.statusHistory : [],
    createdAt,
    updatedAt,
    // Frontend compatibility alias
    submittedAt: createdAt,
  };
}

export function serializeCluster(doc) {
  const data = typeof doc.data === 'function' ? doc.data() : doc;
  const preventiveActions = Array.isArray(data.preventiveActions)
    ? data.preventiveActions.map((action) => ({
        id: action.id,
        title: action.title ?? '',
        owner: action.owner ?? 'Operations Team',
        status: action.status ?? 'Recommended',
        previousStatus: action.previousStatus ?? null,
        updatedAt: toIsoString(action.updatedAt) ?? action.updatedAt ?? null,
      }))
    : [];

  const primaryAction = preventiveActions[0] ?? null;
  const occurrenceCount =
    typeof data.occurrenceCount === 'number'
      ? data.occurrenceCount
      : Array.isArray(data.grievanceIds)
        ? data.grievanceIds.length
        : 0;

  return {
    id: doc.id,
    title: data.title ?? '',
    description: data.description ?? '',
    department: data.department ?? 'General',
    category: data.department ?? 'General',
    severity: data.severity ?? 'Medium',
    trend: data.trend ?? null,
    occurrenceCount,
    occurrences: occurrenceCount,
    rootCause: data.rootCause ?? '',
    uncertaintyNote: data.uncertaintyNote ?? null,
    supportingEvidence: Array.isArray(data.supportingEvidence)
      ? data.supportingEvidence
      : [],
    aiGenerated: Boolean(data.aiGenerated),
    approvedByHuman: Boolean(data.approvedByHuman),
    confidence: typeof data.confidence === 'number' ? data.confidence : 0,
    grievanceIds: Array.isArray(data.grievanceIds) ? data.grievanceIds : [],
    preventiveActions,
    preventiveAction: primaryAction?.title ?? '',
    actionStatus: primaryAction?.status ?? 'Recommended',
    owner: primaryAction?.owner ?? 'Operations Team',
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export function serializeDepartment(doc) {
  const data = typeof doc.data === 'function' ? doc.data() : doc;
  return {
    id: doc.id,
    name: data.name ?? '',
    description: data.description ?? '',
    leadOfficer: data.leadOfficer ?? 'Unassigned',
    active: data.active ?? true,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export function serializeNotification(doc) {
  const data = typeof doc.data === 'function' ? doc.data() : doc;
  return {
    id: doc.id,
    userId: data.userId ?? null,
    grievanceId: data.grievanceId ?? null,
    title: data.title ?? '',
    message: data.message ?? '',
    read: Boolean(data.read),
    createdAt: toIsoString(data.createdAt),
  };
}
