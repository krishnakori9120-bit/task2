import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticateUser, requireRole } from '../middleware/authMiddleware.js';
import {
  analyzeGrievanceWithGemini,
  approveAiRecommendation,
  generateAdminInsights,
} from '../services/geminiService.js';
import {
  validateAiInsightsBody,
  validateDocumentId,
} from '../validators/grievanceValidators.js';

const router = Router();

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: {
      code: 'AI_RATE_LIMIT',
      message: 'AI analysis rate limit reached. Please wait a few minutes.',
    },
  },
});

router.use(aiLimiter);

router.post(
  '/analyze-grievance/:id',
  authenticateUser,
  requireRole('admin', 'officer'),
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
      const analysis = await analyzeGrievanceWithGemini(
        req.db,
        req.validatedId
      );
      res.status(200).json({ ok: true, data: analysis });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/approve-recommendation/:id',
  authenticateUser,
  requireRole('admin', 'officer'),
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
      const updated = await approveAiRecommendation(
        req.db,
        req.validatedId,
        req.user
      );
      res.status(200).json({ ok: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/insights',
  authenticateUser,
  requireRole('admin', 'officer'),
  (req, _res, next) => {
    try {
      req.validatedBody = validateAiInsightsBody(req.body);
      next();
    } catch (err) {
      next(err);
    }
  },
  async (req, res, next) => {
    try {
      const insight = await generateAdminInsights(
        req.db,
        req.validatedBody.question
      );
      res.status(200).json({ ok: true, data: insight });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
