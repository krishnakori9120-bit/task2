import { FieldValue } from 'firebase-admin/firestore';
import { AppError, notFoundError } from '../utils/AppError.js';
import { ACTION_STATUS_TRANSITIONS } from '../validators/grievanceValidators.js';

const CLUSTERS_COLLECTION = 'clusters';
const ACTION_LOGS_COLLECTION = 'action_logs';

export async function updateActionStatus(db, actionId, newStatus) {
  try {
    let clusterRef = null;

    const clusterQuery = await db
      .collection(CLUSTERS_COLLECTION)
      .where('actionIds', 'array-contains', actionId)
      .limit(1)
      .get();

    if (!clusterQuery.empty) {
      clusterRef = clusterQuery.docs[0].ref;
    } else {
      // Fallback lookup in case a cluster document was seeded without the actionIds index field
      const fallbackSnap = await db.collection(CLUSTERS_COLLECTION).limit(100).get();
      const matchedDoc = fallbackSnap.docs.find((doc) => {
        const actions = doc.data()?.preventiveActions;
        return Array.isArray(actions) && actions.some((a) => a.id === actionId);
      });
      if (matchedDoc) {
        clusterRef = matchedDoc.ref;
      }
    }

    if (!clusterRef) {
      throw notFoundError('Preventive action', actionId);
    }

    const logRef = db.collection(ACTION_LOGS_COLLECTION).doc();

    const result = await db.runTransaction(async (tx) => {
      const clusterSnap = await tx.get(clusterRef);
      if (!clusterSnap.exists) {
        throw notFoundError('Cluster', clusterRef.id);
      }

      const clusterData = clusterSnap.data();
      const actions = Array.isArray(clusterData.preventiveActions)
        ? [...clusterData.preventiveActions]
        : [];
      const actionIndex = actions.findIndex((item) => item.id === actionId);

      if (actionIndex === -1) {
        throw notFoundError('Preventive action', actionId);
      }

      const targetAction = actions[actionIndex];
      const currentStatus = targetAction.status ?? 'Recommended';

      if (currentStatus === newStatus) {
        throw new AppError(
          409,
          'INVALID_STATUS_TRANSITION',
          `Action "${actionId}" is already in "${newStatus}" status.`
        );
      }

      const allowedNext = ACTION_STATUS_TRANSITIONS[currentStatus] ?? [];
      if (!allowedNext.includes(newStatus)) {
        throw new AppError(
          409,
          'INVALID_STATUS_TRANSITION',
          `Cannot transition action from "${currentStatus}" to "${newStatus}".`
        );
      }

      const nowIso = new Date().toISOString();
      const updatedAction = {
        ...targetAction,
        previousStatus: currentStatus,
        status: newStatus,
        updatedAt: nowIso,
      };
      actions[actionIndex] = updatedAction;

      tx.update(clusterRef, {
        preventiveActions: actions,
        updatedAt: FieldValue.serverTimestamp(),
      });

      tx.set(logRef, {
        actionId,
        clusterId: clusterSnap.id,
        actionTitle: targetAction.title ?? '',
        previousStatus: currentStatus,
        newStatus,
        updatedAt: FieldValue.serverTimestamp(),
      });

      return {
        action: updatedAction,
        clusterId: clusterSnap.id,
        logId: logRef.id,
      };
    });

    return result;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      503,
      'DATABASE_WRITE_FAILED',
      'Unable to update preventive action status in Firestore.'
    );
  }
}
