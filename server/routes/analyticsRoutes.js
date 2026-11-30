import { Router } from 'express';
import { authenticateUser, requireRole } from '../middleware/authMiddleware.js';
import { getAnalyticsSummary } from '../services/analyticsService.js';

const router = Router();

router.get(
  '/summary',
  authenticateUser,
  requireRole('admin', 'officer'),
  async (req, res, next) => {
    try {
      const summary = await getAnalyticsSummary(req.db);
      res.status(200).json({ ok: true, data: summary });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
