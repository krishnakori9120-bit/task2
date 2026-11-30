import { validationError } from '../utils/AppError.js';

export const ALLOWED_SEVERITIES = ['High', 'Medium', 'Low'];
export const ALLOWED_GRIEVANCE_STATUSES = [
  'New',
  'Repeated Pattern',
  'Under Review',
  'In Progress',
  'Action Assigned',
  'Resolved',
  'Rejected',
];
export const ALLOWED_ACTION_STATUSES = [
  'Recommended',
  'In Review',
  'Planned',
  'In Progress',
  'Completed',
];
export const ALLOWED_USER_ROLES = ['citizen', 'officer', 'admin'];

export const ACTION_STATUS_TRANSITIONS = {
  Recommended: ['In Review', 'Planned', 'In Progress', 'Completed'],
  'In Review': ['Recommended', 'Planned', 'In Progress', 'Completed'],
  Planned: ['In Review', 'In Progress', 'Completed'],
  'In Progress': ['In Review', 'Planned', 'Completed'],
  Completed: ['In Review', 'In Progress', 'Recommended'],
};

const DOC_ID_REGEX = /^[a-zA-Z0-9_-]{3,128}$/;
const ALLOWED_IMAGE_MIME = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_IMAGE_DATA_URL_LENGTH = 480_000; // ~350KB binary image in base64

function assertPlainObject(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw validationError(`${label} must be a JSON object.`);
  }
}

function cleanRequiredString(value, field, minLen, maxLen) {
  if (typeof value !== 'string') {
    throw validationError(`${field} is required and must be a string.`);
  }
  const trimmed = value.trim();
  if (trimmed.length < minLen || trimmed.length > maxLen) {
    throw validationError(
      `${field} must be between ${minLen} and ${maxLen} characters.`
    );
  }
  return trimmed;
}

function cleanOptionalString(value, field, maxLen, fallback) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  if (typeof value !== 'string') {
    throw validationError(`${field} must be a string.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLen) {
    throw validationError(`${field} must be at most ${maxLen} characters.`);
  }
  return trimmed || fallback;
}

export function validateDocumentId(id, label = 'Document ID') {
  if (typeof id !== 'string' || !DOC_ID_REGEX.test(id)) {
    throw validationError(
      `${label} must be 3-128 characters using letters, numbers, hyphens, or underscores.`
    );
  }
  return id;
}

function hasValidImageMagicBytes(mimeType, base64Body) {
  let bytes;
  try {
    bytes = Buffer.from(base64Body.slice(0, 64), 'base64');
  } catch {
    return false;
  }

  if (mimeType === 'image/png') {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }

  if (mimeType === 'image/jpeg') {
    return (
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    );
  }

  if (mimeType === 'image/webp') {
    return (
      bytes.length >= 12 &&
      bytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
      bytes.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }

  return false;
}

function validateAttachment(attachment) {
  if (attachment === undefined || attachment === null) return null;
  assertPlainObject(attachment, 'attachment');

  const name = cleanRequiredString(attachment.name, 'attachment.name', 1, 120)
    .replace(/\.\./g, '_')
    .replace(/[^a-zA-Z0-9._-]/g, '_');
  const mimeType = cleanRequiredString(
    attachment.mimeType,
    'attachment.mimeType',
    5,
    40
  );

  if (!ALLOWED_IMAGE_MIME.includes(mimeType)) {
    throw validationError(
      `attachment.mimeType must be one of: ${ALLOWED_IMAGE_MIME.join(', ')}.`
    );
  }

  const dataUrl = cleanRequiredString(
    attachment.dataUrl,
    'attachment.dataUrl',
    20,
    MAX_IMAGE_DATA_URL_LENGTH
  );

  const prefix = `data:${mimeType};base64,`;
  if (!dataUrl.startsWith(prefix)) {
    throw validationError(
      'attachment.dataUrl must be a valid base64 data URL matching its mimeType.'
    );
  }

  const base64Body = dataUrl.slice(prefix.length);
  if (!/^[A-Za-z0-9+/=]+$/.test(base64Body) || !hasValidImageMagicBytes(mimeType, base64Body)) {
    throw validationError(
      'attachment.dataUrl file contents do not match a valid PNG, JPEG, or WEBP image.'
    );
  }

  return {
    name,
    mimeType,
    dataUrl,
  };
}

function validateCoordinates(coordinates) {
  if (coordinates === undefined || coordinates === null) return null;
  assertPlainObject(coordinates, 'coordinates');

  const lat = Number(coordinates.lat);
  const lng = Number(coordinates.lng);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw validationError('coordinates.lat must be a number between -90 and 90.');
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw validationError(
      'coordinates.lng must be a number between -180 and 180.'
    );
  }

  let accuracy = null;
  if (coordinates.accuracy !== undefined && coordinates.accuracy !== null) {
    const parsedAcc = Number(coordinates.accuracy);
    if (!Number.isFinite(parsedAcc) || parsedAcc < 0 || parsedAcc > 100000) {
      throw validationError(
        'coordinates.accuracy must be a non-negative number.'
      );
    }
    accuracy = Math.round(parsedAcc);
  }

  return {
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
    accuracy,
  };
}

export function validateCreateGrievance(body) {
  assertPlainObject(body, 'Request body');

  const errors = [];
  let title = '';
  let description = '';
  let department = '';
  let category = '';
  let location = 'Unspecified';
  let severity = 'Medium';
  let reporterDisplayName = 'Anonymous';
  let reporterChannel = 'Web';
  let attachment = null;
  let coordinates = null;

  try {
    title = cleanRequiredString(body.title, 'title', 5, 160);
  } catch (err) {
    errors.push(err.message);
  }

  try {
    description = cleanRequiredString(body.description, 'description', 10, 2000);
  } catch (err) {
    errors.push(err.message);
  }

  try {
    department = cleanRequiredString(body.department, 'department', 2, 80);
  } catch (err) {
    errors.push(err.message);
  }

  try {
    category = cleanRequiredString(body.category, 'category', 2, 80);
  } catch (err) {
    errors.push(err.message);
  }

  try {
    location = cleanOptionalString(body.location, 'location', 120, 'Unspecified');
  } catch (err) {
    errors.push(err.message);
  }

  if (body.severity !== undefined) {
    if (!ALLOWED_SEVERITIES.includes(body.severity)) {
      errors.push(
        `severity must be one of: ${ALLOWED_SEVERITIES.join(', ')}.`
      );
    } else {
      severity = body.severity;
    }
  }

  if (body.reporter !== undefined) {
    if (
      typeof body.reporter !== 'object' ||
      body.reporter === null ||
      Array.isArray(body.reporter)
    ) {
      errors.push('reporter must be an object with displayName and channel.');
    } else {
      try {
        reporterDisplayName = cleanOptionalString(
          body.reporter.displayName,
          'reporter.displayName',
          80,
          'Anonymous'
        );
        reporterChannel = cleanOptionalString(
          body.reporter.channel,
          'reporter.channel',
          40,
          'Web'
        );
      } catch (err) {
        errors.push(err.message);
      }
    }
  } else if (body.reporterName !== undefined) {
    try {
      reporterDisplayName = cleanOptionalString(
        body.reporterName,
        'reporterName',
        80,
        'Anonymous'
      );
    } catch (err) {
      errors.push(err.message);
    }
  }

  try {
    attachment = validateAttachment(body.attachment);
  } catch (err) {
    errors.push(err.message);
  }

  try {
    coordinates = validateCoordinates(body.coordinates);
  } catch (err) {
    errors.push(err.message);
  }

  if (errors.length > 0) {
    throw validationError('Invalid grievance input.', errors);
  }

  return {
    title,
    description,
    department,
    category,
    location,
    severity,
    attachment,
    coordinates,
    reporter: {
      displayName: reporterDisplayName,
      channel: reporterChannel,
    },
  };
}

export function validateAdminGrievanceUpdate(body) {
  assertPlainObject(body, 'Request body');

  const updates = {};

  if (body.status !== undefined) {
    if (!ALLOWED_GRIEVANCE_STATUSES.includes(body.status)) {
      throw validationError(
        `status must be one of: ${ALLOWED_GRIEVANCE_STATUSES.join(', ')}.`
      );
    }
    updates.status = body.status;
  }

  if (body.severity !== undefined) {
    if (!ALLOWED_SEVERITIES.includes(body.severity)) {
      throw validationError(
        `severity must be one of: ${ALLOWED_SEVERITIES.join(', ')}.`
      );
    }
    updates.severity = body.severity;
  }

  if (body.department !== undefined) {
    updates.department = cleanRequiredString(
      body.department,
      'department',
      2,
      80
    );
  }

  if (body.assignedOfficer !== undefined) {
    updates.assignedOfficer =
      body.assignedOfficer === null || body.assignedOfficer === ''
        ? null
        : cleanRequiredString(body.assignedOfficer, 'assignedOfficer', 2, 80);
  }

  if (body.adminRemark !== undefined) {
    updates.adminRemark = cleanOptionalString(
      body.adminRemark,
      'adminRemark',
      1000,
      ''
    );
  }

  if (Object.keys(updates).length === 0) {
    throw validationError(
      'At least one updatable field (status, department, severity, assignedOfficer, adminRemark) is required.'
    );
  }

  return updates;
}

export function validatePaginationQuery(query, { allowStatus = false } = {}) {
  let limit = 20;
  if (query.limit !== undefined) {
    const parsedLimit = Number(query.limit);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 50) {
      throw validationError('limit must be an integer between 1 and 50.');
    }
    limit = parsedLimit;
  }

  let cursor = null;
  if (query.cursor !== undefined && query.cursor !== '') {
    cursor = validateDocumentId(String(query.cursor), 'cursor');
  }

  const department =
    typeof query.department === 'string' && query.department.trim() !== ''
      ? query.department.trim()
      : null;

  let severity = null;
  if (query.severity !== undefined && query.severity !== '') {
    if (!ALLOWED_SEVERITIES.includes(query.severity)) {
      throw validationError(
        `severity must be one of: ${ALLOWED_SEVERITIES.join(', ')}.`
      );
    }
    severity = query.severity;
  }

  let status = null;
  if (allowStatus && query.status !== undefined && query.status !== '') {
    if (!ALLOWED_GRIEVANCE_STATUSES.includes(query.status)) {
      throw validationError(
        `status must be one of: ${ALLOWED_GRIEVANCE_STATUSES.join(', ')}.`
      );
    }
    status = query.status;
  }

  return { limit, cursor, department, severity, status };
}

export function validateActionStatusUpdate(body) {
  assertPlainObject(body, 'Request body');

  if (
    typeof body.status !== 'string' ||
    !ALLOWED_ACTION_STATUSES.includes(body.status)
  ) {
    throw validationError(
      `status is required and must be one of: ${ALLOWED_ACTION_STATUSES.join(', ')}.`
    );
  }

  return { status: body.status };
}

export function validateProfileUpdate(body) {
  assertPlainObject(body, 'Request body');

  const updates = {};
  if (body.displayName !== undefined) {
    updates.displayName = cleanRequiredString(
      body.displayName,
      'displayName',
      2,
      80
    );
  }
  if (body.notificationsEnabled !== undefined) {
    if (typeof body.notificationsEnabled !== 'boolean') {
      throw validationError('notificationsEnabled must be a boolean.');
    }
    updates.notificationsEnabled = body.notificationsEnabled;
  }

  if (Object.keys(updates).length === 0) {
    throw validationError(
      'At least one field (displayName or notificationsEnabled) is required.'
    );
  }

  return updates;
}

export function validateDepartmentBody(body) {
  assertPlainObject(body, 'Request body');
  return {
    name: cleanRequiredString(body.name, 'name', 2, 80),
    description: cleanRequiredString(body.description, 'description', 5, 300),
    leadOfficer: cleanOptionalString(
      body.leadOfficer,
      'leadOfficer',
      80,
      'Unassigned'
    ),
  };
}

export function validateAiInsightsBody(body) {
  assertPlainObject(body, 'Request body');
  return {
    question: cleanRequiredString(body.question, 'question', 3, 400),
  };
}
