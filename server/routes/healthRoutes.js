import { Router } from 'express';
import { env } from '../config/env.js';
import { getFirebaseHealth } from '../config/firebase.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const firebase = await getFirebaseHealth();
    const geminiConfigured = Boolean(env.gemini.apiKey);

    res.status(200).json({
      ok: true,
      service: 'grievanceiq-ai-api',
      environment: env.nodeEnv,
      nodeVersion: process.version,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      firebase,
      gemini: {
        configured: geminiConfigured,
        status: geminiConfigured ? 'ready' : 'not_configured',
        model: env.gemini.model,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
