import { Router } from 'express';
import { authenticateUser, requireRole } from '../middleware/authMiddleware.js';
import {
  createDepartment,
  listDepartments,
  updateDepartment,
} from '../services/departmentService.js';
import {
  validateDepartmentBody,
  validateDocumentId,
} from '../validators/grievanceValidators.js';

const router = Router();

router.get('/', authenticateUser, async (req, res, next) => {
  try {
    const items = await listDepartments(req.db);
    res.status(200).json({ ok: true, data: items });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  authenticateUser,
  requireRole('admin'),
  (req, _res, next) => {
    try {
      req.validatedBody = validateDepartmentBody(req.body);
      next();
    } catch (err) {
      next(err);
    }
  },
  async (req, res, next) => {
    try {
      const created = await createDepartment(req.db, req.validatedBody);
      res.status(201).json({ ok: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id',
  authenticateUser,
  requireRole('admin'),
  (req, _res, next) => {
    try {
      req.validatedId = validateDocumentId(req.params.id, 'Department ID');
      req.validatedBody = validateDepartmentBody(req.body);
      next();
    } catch (err) {
      next(err);
    }
  },
  async (req, res, next) => {
    try {
      const updated = await updateDepartment(
        req.db,
        req.validatedId,
        req.validatedBody
      );
      res.status(200).json({ ok: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
