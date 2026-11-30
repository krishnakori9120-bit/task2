import { Router } from 'express';
import { authenticateUser, requireRole } from '../middleware/authMiddleware.js';
import { getClusterById, listClusters } from '../services/clusterService.js';
import {
  validateDocumentId,
  validatePaginationQuery,
} from '../validators/grievanceValidators.js';

const router = Router();

router.get(
  '/',
  authenticateUser,
  requireRole('admin', 'officer'),
  (req, _res, next) => {
    try {
      req.validatedQuery = validatePaginationQuery(req.query, {
        allowStatus: false,
      });
      next();
    } catch (err) {
      next(err);
    }
  },
  async (req, res, next) => {
    try {
      const result = await listClusters(req.db, req.validatedQuery);
      res.status(200).json({
        ok: true,
        data: result.items,
        pagination: result.pagination,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/:id',
  authenticateUser,
  requireRole('admin', 'officer'),
  (req, _res, next) => {
    try {
      req.validatedId = validateDocumentId(req.params.id, 'Cluster ID');
      next();
    } catch (err) {
      next(err);
    }
  },
  async (req, res, next) => {
    try {
      const cluster = await getClusterById(req.db, req.validatedId);
      res.status(200).json({
        ok: true,
        data: cluster,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
