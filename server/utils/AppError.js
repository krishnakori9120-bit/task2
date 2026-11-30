export class AppError extends Error {
  constructor(statusCode, code, message, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function validationError(message, details = null) {
  return new AppError(400, 'VALIDATION_ERROR', message, details);
}

export function notFoundError(resource, id) {
  return new AppError(
    404,
    'RESOURCE_NOT_FOUND',
    `${resource} "${id}" was not found.`
  );
}

export function databaseUnavailableError(
  message = 'Firestore database is not configured or temporarily unavailable.'
) {
  return new AppError(503, 'DATABASE_UNAVAILABLE', message);
}
