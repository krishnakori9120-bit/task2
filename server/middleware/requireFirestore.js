import { getFirestoreDb } from '../config/firebase.js';
import { databaseUnavailableError } from '../utils/AppError.js';

export function requireFirestore(req, _res, next) {
  const db = getFirestoreDb();
  if (!db) {
    return next(databaseUnavailableError());
  }
  req.db = db;
  return next();
}
