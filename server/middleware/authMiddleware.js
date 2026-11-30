import { FieldValue } from 'firebase-admin/firestore';
import { env } from '../config/env.js';
import { getFirebaseAuth, getFirestoreDb } from '../config/firebase.js';
import { AppError, databaseUnavailableError } from '../utils/AppError.js';

const USERS_COLLECTION = 'users';

export async function authenticateUser(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(
      new AppError(401, 'AUTH_REQUIRED', 'Authentication token is required.')
    );
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(
      new AppError(401, 'AUTH_REQUIRED', 'Authentication token is required.')
    );
  }

  const auth = getFirebaseAuth();
  const db = getFirestoreDb();
  if (!auth || !db) {
    return next(databaseUnavailableError());
  }

  try {
    // Check token revocation so logged-out / revoked sessions are rejected immediately
    const decoded = await auth.verifyIdToken(token, true);
    const email = (decoded.email ?? '').toLowerCase();
    const userRef = db.collection(USERS_COLLECTION).doc(decoded.uid);
    const userSnap = await userRef.get();

    let role = env.adminEmails.includes(email) ? 'admin' : 'citizen';
    let displayName =
      decoded.name || (email ? email.split('@')[0] : 'Citizen User');
    let department = null;
    let notificationsEnabled = true;

    if (userSnap.exists) {
      const data = userSnap.data();
      // Allow env admin bootstrap while never allowing self-promotion via client payload
      role = env.adminEmails.includes(email) ? 'admin' : data.role || 'citizen';
      displayName = data.displayName || displayName;
      department = data.department ?? null;
      notificationsEnabled = data.notificationsEnabled ?? true;
    } else {
      await userRef.set({
        uid: decoded.uid,
        email,
        displayName,
        role,
        department,
        notificationsEnabled,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    req.db = db;
    req.user = {
      uid: decoded.uid,
      email,
      displayName,
      role,
      department,
      notificationsEnabled,
    };

    return next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    return next(
      new AppError(
        401,
        'INVALID_TOKEN',
        'Invalid or expired authentication session.'
      )
    );
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(
        new AppError(401, 'AUTH_REQUIRED', 'Authentication is required.')
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          403,
          'FORBIDDEN',
          'You do not have permission to perform this action.'
        )
      );
    }

    return next();
  };
}
