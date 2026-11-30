import { AppError, notFoundError } from '../utils/AppError.js';
import { serializeNotification } from '../utils/firestoreSerializers.js';

const COLLECTION = 'notifications';

export async function listUserNotifications(db, userId) {
  try {
    const snap = await db
      .collection(COLLECTION)
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(30)
      .get();
    return snap.docs.map(serializeNotification);
  } catch {
    throw new AppError(
      503,
      'DATABASE_QUERY_FAILED',
      'Unable to fetch notifications from Firestore.'
    );
  }
}

export async function markNotificationRead(db, notificationId, userId) {
  try {
    const docRef = db.collection(COLLECTION).doc(notificationId);
    const snap = await docRef.get();
    if (!snap.exists) {
      throw notFoundError('Notification', notificationId);
    }
    if (snap.data().userId !== userId) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'You cannot update another user notification.'
      );
    }
    await docRef.update({ read: true });
    const updated = await docRef.get();
    return serializeNotification(updated);
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      503,
      'DATABASE_WRITE_FAILED',
      'Unable to update notification in Firestore.'
    );
  }
}
