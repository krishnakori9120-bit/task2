import { Router } from 'express';
import { authenticateUser } from '../middleware/authMiddleware.js';
import {
  listUserNotifications,
  markNotificationRead,
} from '../services/notificationService.js';
import { validateDocumentId } from '../validators/grievanceValidators.js';

const router = Router();

router.get('/', authenticateUser, async (req, res, next) => {
  try {
    const items = await listUserNotifications(req.db, req.user.uid);
    res.status(200).json({ ok: true, data: items });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id/read',
  authenticateUser,
  (req, _res, next) => {
    try {
      req.validatedId = validateDocumentId(req.params.id, 'Notification ID');
      next();
    } catch (err) {
      next(err);
    }
  },
  async (req, res, next) => {
    try {
      const updated = await markNotificationRead(
        req.db,
        req.validatedId,
        req.user.uid
      );
      res.status(200).json({ ok: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
