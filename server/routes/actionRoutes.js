import { Router } from 'express';
import { authenticateUser, requireRole } from '../middleware/authMiddleware.js';
import { updateActionStatus } from '../services/actionService.js';
import {
  validateActionStatusUpdate,
  validateDocumentId,
} from '../validators/grievanceValidators.js';

const router = Router();

router.patch(
  '/:id',
  authenticateUser,
  requireRole('admin', 'officer'),
  (req, _res, next) => {
    try {
      req.validatedId = validateDocumentId(req.params.id, 'Action ID');
      req.validatedBody = validateActionStatusUpdate(req.body);
      next();
    } catch (err) {
      next(err);
    }
  },
  async (req, res, next) => {
    try {
      const result = await updateActionStatus(
        req.db,
        req.validatedId,
        req.validatedBody.status
      );
      res.status(200).json({
        ok: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
