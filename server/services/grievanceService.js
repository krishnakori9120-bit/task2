import { FieldValue } from 'firebase-admin/firestore';
import { AppError, notFoundError } from '../utils/AppError.js';
import { serializeGrievance } from '../utils/firestoreSerializers.js';
import { runPaginatedQuery } from './firestorePagination.js';

const COLLECTION = 'grievances';
const NOTIFICATIONS_COLLECTION = 'notifications';

function generateComplaintCode() {
  const year = new Date().getFullYear();
  const suffix = Date.now().toString(36).toUpperCase().slice(-5);
  const rand = Math.random().toString(36).toUpperCase().slice(2, 5);
  return `GRV-${year}-${suffix}${rand}`;
}

export async function listGrievances(db, queryOptions, user) {
  const { limit, cursor, department, severity, status } = queryOptions;

  const filters = [
    ['department', '==', department],
    ['severity', '==', severity],
    ['status', '==', status],
  ];

  // Citizens can only list their own grievances
  if (user?.role === 'citizen') {
    filters.push(['reporterUid', '==', user.uid]);
  }

  return runPaginatedQuery({
    collectionRef: db.collection(COLLECTION),
    filters,
    orderByField: 'createdAt',
    orderDirection: 'desc',
    limit,
    cursor,
    serialize: serializeGrievance,
  });
}

export async function getGrievanceById(db, id, user) {
  try {
    const docSnap = await db.collection(COLLECTION).doc(id).get();
    if (!docSnap.exists) {
      throw notFoundError('Grievance', id);
    }

    const data = docSnap.data();
    if (user?.role === 'citizen' && data.reporterUid !== user.uid) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'You can only view grievances you submitted.'
      );
    }

    return serializeGrievance(docSnap);
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      503,
      'DATABASE_QUERY_FAILED',
      'Unable to retrieve grievance from Firestore.'
    );
  }
}

export async function createGrievance(db, payload, user) {
  try {
    const docRef = db.collection(COLLECTION).doc();
    const complaintCode = generateComplaintCode();
    const nowIso = new Date().toISOString();
    const reporterName =
      payload.reporter?.displayName &&
      payload.reporter.displayName !== 'Anonymous'
        ? payload.reporter.displayName
        : user?.displayName || 'Citizen';

    await docRef.set({
      complaintCode,
      title: payload.title,
      description: payload.description,
      department: payload.department,
      category: payload.category,
      location: payload.location,
      coordinates: payload.coordinates ?? null,
      attachment: payload.attachment ?? null,
      reporterUid: user?.uid ?? null,
      reporter: {
        displayName: reporterName,
        channel: payload.reporter?.channel ?? 'Web',
      },
      severity: payload.severity,
      status: 'New',
      assignedOfficer: null,
      adminRemark: '',
      clusterId: null,
      aiAnalysis: null,
      statusHistory: [
        {
          status: 'New',
          note: 'Grievance registered in GrievanceIQ AI.',
          updatedBy: reporterName,
          updatedAt: nowIso,
        },
      ],
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    if (user?.uid) {
      await db.collection(NOTIFICATIONS_COLLECTION).add({
        userId: user.uid,
        grievanceId: docRef.id,
        title: `Complaint ${complaintCode} Registered`,
        message: `Your grievance "${payload.title}" was submitted to ${payload.department}.`,
        read: false,
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    const createdSnap = await docRef.get();
    return serializeGrievance(createdSnap);
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      503,
      'DATABASE_WRITE_FAILED',
      'Unable to save grievance to Firestore.'
    );
  }
}

export async function updateGrievanceByAdmin(db, id, updates, adminUser) {
  try {
    const docRef = db.collection(COLLECTION).doc(id);

    const updated = await db.runTransaction(async (tx) => {
      const snap = await tx.get(docRef);
      if (!snap.exists) {
        throw notFoundError('Grievance', id);
      }

      const existing = snap.data();
      const history = Array.isArray(existing.statusHistory)
        ? [...existing.statusHistory]
        : [];
      const nextStatus = updates.status ?? existing.status ?? 'New';
      const nowIso = new Date().toISOString();

      history.push({
        status: nextStatus,
        note:
          updates.adminRemark ||
          `Updated by ${adminUser.displayName} (${adminUser.role}).`,
        updatedBy: adminUser.displayName,
        updatedAt: nowIso,
      });

      const patchData = {
        ...updates,
        statusHistory: history,
        updatedAt: FieldValue.serverTimestamp(),
      };

      tx.update(docRef, patchData);

      if (existing.reporterUid) {
        const notifRef = db.collection(NOTIFICATIONS_COLLECTION).doc();
        tx.set(notifRef, {
          userId: existing.reporterUid,
          grievanceId: id,
          title: `Grievance ${existing.complaintCode ?? id} Updated`,
          message: `Status is now "${nextStatus}"${
            updates.department ? ` (${updates.department})` : ''
          }.`,
          read: false,
          createdAt: FieldValue.serverTimestamp(),
        });
      }

      return { id: snap.id, data: { ...existing, ...patchData } };
    });

    const refreshed = await docRef.get();
    return refreshed.exists ? serializeGrievance(refreshed) : updated;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      503,
      'DATABASE_WRITE_FAILED',
      'Unable to update grievance in Firestore.'
    );
  }
}

export async function deleteGrievance(db, id, user) {
  try {
    const docRef = db.collection(COLLECTION).doc(id);
    const snap = await docRef.get();
    if (!snap.exists) {
      throw notFoundError('Grievance', id);
    }

    const existing = snap.data();
    const isAdminOrOfficer =
      user?.role === 'admin' || user?.role === 'officer';
    const isOwnNewGrievance =
      user?.role === 'citizen' &&
      existing.reporterUid === user.uid &&
      existing.status === 'New';

    if (!isAdminOrOfficer && !isOwnNewGrievance) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'Only administrators or owners of unreviewed ("New") grievances can delete this record.'
      );
    }

    await docRef.delete();

    await db.collection('action_logs').add({
      actionId: `DELETE-${id}`,
      clusterId: existing.clusterId ?? null,
      actionTitle: `Grievance ${existing.complaintCode ?? id} deleted by ${user.displayName}`,
      previousStatus: existing.status ?? 'New',
      newStatus: 'Deleted',
      updatedAt: FieldValue.serverTimestamp(),
    });

    return { id, deleted: true };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      503,
      'DATABASE_WRITE_FAILED',
      'Unable to delete grievance from Firestore.'
    );
  }
}
