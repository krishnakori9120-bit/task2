import { FieldValue } from 'firebase-admin/firestore';
import { AppError, notFoundError } from '../utils/AppError.js';
import { serializeDepartment } from '../utils/firestoreSerializers.js';

const COLLECTION = 'departments';

export async function listDepartments(db) {
  try {
    const snap = await db.collection(COLLECTION).orderBy('name', 'asc').get();
    return snap.docs.map(serializeDepartment);
  } catch {
    throw new AppError(
      503,
      'DATABASE_QUERY_FAILED',
      'Unable to retrieve departments from Firestore.'
    );
  }
}

export async function createDepartment(db, payload) {
  try {
    const docRef = db.collection(COLLECTION).doc();
    await docRef.set({
      name: payload.name,
      description: payload.description,
      leadOfficer: payload.leadOfficer,
      active: true,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    const created = await docRef.get();
    return serializeDepartment(created);
  } catch {
    throw new AppError(
      503,
      'DATABASE_WRITE_FAILED',
      'Unable to create department in Firestore.'
    );
  }
}

export async function updateDepartment(db, id, payload) {
  try {
    const docRef = db.collection(COLLECTION).doc(id);
    const snap = await docRef.get();
    if (!snap.exists) {
      throw notFoundError('Department', id);
    }

    await docRef.update({
      ...payload,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const refreshed = await docRef.get();
    return serializeDepartment(refreshed);
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      503,
      'DATABASE_WRITE_FAILED',
      'Unable to update department in Firestore.'
    );
  }
}
