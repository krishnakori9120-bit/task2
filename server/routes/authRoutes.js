import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { authenticateUser, requireRole } from '../middleware/authMiddleware.js';
import { AppError, notFoundError, validationError } from '../utils/AppError.js';
import {
  ALLOWED_USER_ROLES,
  validateDocumentId,
  validateProfileUpdate,
} from '../validators/grievanceValidators.js';

const router = Router();

router.get('/me', authenticateUser, (req, res) => {
  res.status(200).json({
    ok: true,
    data: req.user,
  });
});

router.patch(
  '/profile',
  authenticateUser,
  (req, _res, next) => {
    try {
      req.validatedBody = validateProfileUpdate(req.body);
      next();
    } catch (err) {
      next(err);
    }
  },
  async (req, res, next) => {
    try {
      const userRef = req.db.collection('users').doc(req.user.uid);
      await userRef.update({
        ...req.validatedBody,
        updatedAt: FieldValue.serverTimestamp(),
      });
      const updatedSnap = await userRef.get();
      const data = updatedSnap.data();
      res.status(200).json({
        ok: true,
        data: {
          uid: req.user.uid,
          email: data.email ?? req.user.email,
          displayName: data.displayName ?? req.user.displayName,
          role: data.role ?? req.user.role,
          department: data.department ?? null,
          notificationsEnabled: data.notificationsEnabled ?? true,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/users',
  authenticateUser,
  requireRole('admin'),
  async (req, res, next) => {
    try {
      const snap = await req.db.collection('users').limit(100).get();
      const users = snap.docs.map((doc) => {
        const d = doc.data();
        return {
          uid: doc.id,
          email: d.email ?? '',
          displayName: d.displayName ?? '',
          role: d.role ?? 'citizen',
          department: d.department ?? null,
        };
      });
      res.status(200).json({ ok: true, data: users });
    } catch {
      next(
        new AppError(
          503,
          'DATABASE_QUERY_FAILED',
          'Unable to fetch user directory.'
        )
      );
    }
  }
);

router.patch(
  '/users/:id/role',
  authenticateUser,
  requireRole('admin'),
  (req, _res, next) => {
    try {
      req.validatedId = validateDocumentId(req.params.id, 'User ID');
      if (
        !req.body ||
        typeof req.body.role !== 'string' ||
        !ALLOWED_USER_ROLES.includes(req.body.role)
      ) {
        throw validationError(
          `role must be one of: ${ALLOWED_USER_ROLES.join(', ')}.`
        );
      }
      req.validatedRole = req.body.role;
      req.validatedDepartment =
        typeof req.body.department === 'string' && req.body.department.trim()
          ? req.body.department.trim().slice(0, 80)
          : null;
      next();
    } catch (err) {
      next(err);
    }
  },
  async (req, res, next) => {
    try {
      const userRef = req.db.collection('users').doc(req.validatedId);
      const snap = await userRef.get();
      if (!snap.exists) {
        throw notFoundError('User', req.validatedId);
      }
      if (req.validatedId === req.user.uid && req.validatedRole !== 'admin') {
        throw validationError(
          'Administrators cannot demote their own active admin account.'
        );
      }
      await userRef.update({
        role: req.validatedRole,
        department: req.validatedDepartment,
        updatedAt: FieldValue.serverTimestamp(),
      });
      res.status(200).json({
        ok: true,
        data: {
          uid: req.validatedId,
          role: req.validatedRole,
          department: req.validatedDepartment,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
