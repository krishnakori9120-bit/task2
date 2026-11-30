import { Router } from 'express';
import { authenticateUser, requireRole } from '../middleware/authMiddleware.js';
import {
  createGrievance,
  deleteGrievance,
  getGrievanceById,
  listGrievances,
  updateGrievanceByAdmin,
} from '../services/grievanceService.js';
import {
  validateAdminGrievanceUpdate,
  validateCreateGrievance,
  validateDocumentId,
  validatePaginationQuery,
} from '../validators/grievanceValidators.js';

const router = Router();

router.get(
  '/',
  authenticateUser,
  (req, _res, next) => {
    try {
      req.validatedQuery = validatePaginationQuery(req.query, {
        allowStatus: true,
      });
      next();
    } catch (err) {
      next(err);
    }
  },
  async (req, res, next) => {
    try {
      const result = await listGrievances(
        req.db,
        req.validatedQuery,
        req.user
      );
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

router.post(
  '/',
  authenticateUser,
  (req, _res, next) => {
    try {
      req.validatedBody = validateCreateGrievance(req.body);
      next();
    } catch (err) {
      next(err);
    }
  },
  async (req, res, next) => {
    try {
      const created = await createGrievance(
        req.db,
        req.validatedBody,
        req.user
      );
      res.status(201).json({
        ok: true,
        data: created,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/:id',
  authenticateUser,
  (req, _res, next) => {
    try {
      req.validatedId = validateDocumentId(req.params.id, 'Grievance ID');
      next();
    } catch (err) {
      next(err);
    }
  },
  async (req, res, next) => {
    try {
      const grievance = await getGrievanceById(
        req.db,
        req.validatedId,
        req.user
      );
      res.status(200).json({
        ok: true,
        data: grievance,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id',
  authenticateUser,
  requireRole('admin', 'officer'),
  (req, _res, next) => {
    try {
      req.validatedId = validateDocumentId(req.params.id, 'Grievance ID');
      req.validatedBody = validateAdminGrievanceUpdate(req.body);
      next();
    } catch (err) {
      next(err);
    }
  },
  async (req, res, next) => {
    try {
      const updated = await updateGrievanceByAdmin(
        req.db,
        req.validatedId,
        req.validatedBody,
        req.user
      );
      res.status(200).json({
        ok: true,
        data: updated,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/:id',
  authenticateUser,
  (req, _res, next) => {
    try {
      req.validatedId = validateDocumentId(req.params.id, 'Grievance ID');
      next();
    } catch (err) {
      next(err);
    }
  },
  async (req, res, next) => {
    try {
      const result = await deleteGrievance(req.db, req.validatedId, req.user);
      res.status(200).json({ ok: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
