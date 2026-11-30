import cors from 'cors';
import express from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import actionRoutes from './routes/actionRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import authRoutes from './routes/authRoutes.js';
import clusterRoutes from './routes/clusterRoutes.js';
import departmentRoutes from './routes/departmentRoutes.js';
import grievanceRoutes from './routes/grievanceRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';

const app = express();

// Trust first proxy (required for accurate rate-limiting behind Vercel / reverse proxies)
app.set('trust proxy', 1);

// Security headers
app.use(helmet());

// Controlled CORS allowlist
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS_ORIGIN_BLOCKED'));
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Request body limit to prevent oversized payload attacks (supports optional compressed <=350KB image attachment)
app.use(express.json({ limit: '600kb' }));

function getClientRateLimitKey(req) {
  const forwarded = req.headers['x-forwarded-for'];
  const firstForwardedIp =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : Array.isArray(forwarded)
        ? forwarded[0]?.trim()
        : '';
  const rawIp = firstForwardedIp || req.ip || req.socket?.remoteAddress;
  return rawIp ? ipKeyGenerator(rawIp) : 'unknown-client';
}

const rateLimitSharedOptions = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: true,
  legacyHeaders: false,
  passOnStoreError: true,
  keyGenerator: getClientRateLimitKey,
  validate: {
    ip: false,
    trustProxy: false,
    xForwardedForHeader: false,
    forwardedHeader: false,
  },
};

// Rate limiting on API routes
const apiLimiter = rateLimit({
  ...rateLimitSharedOptions,
  max: 150,
  message: {
    ok: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests. Please try again shortly.',
    },
  },
});

const authLimiter = rateLimit({
  ...rateLimitSharedOptions,
  max: 40,
  message: {
    ok: false,
    error: {
      code: 'AUTH_RATE_LIMIT',
      message: 'Too many authentication requests. Please wait before trying again.',
    },
  },
});

app.use('/api', apiLimiter);

// Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/grievances', grievanceRoutes);
app.use('/api/clusters', clusterRoutes);
app.use('/api/actions', actionRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/ai', aiRoutes);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
