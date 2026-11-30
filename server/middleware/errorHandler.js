import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    ok: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found.`,
    },
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      ok: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request body.',
      },
    });
  }

  if (err?.message === 'CORS_ORIGIN_BLOCKED') {
    return res.status(403).json({
      ok: false,
      error: {
        code: 'CORS_FORBIDDEN',
        message: 'Origin not allowed by CORS policy.',
      },
    });
  }

  const isTrustedAppError = err instanceof AppError;
  const statusCode =
    typeof err?.statusCode === 'number' && err.statusCode >= 400
      ? err.statusCode
      : 500;

  if (!isTrustedAppError && !env.isProduction) {
    console.error('[API Error]', err);
  }

  const errorPayload = {
    code: err?.code ?? 'INTERNAL_SERVER_ERROR',
    message:
      (isTrustedAppError || statusCode < 500) && err?.message
        ? err.message
        : 'An unexpected server error occurred.',
  };

  if (isTrustedAppError && err?.details) {
    errorPayload.details = err.details;
  }

  return res.status(statusCode).json({
    ok: false,
    error: errorPayload,
  });
}
