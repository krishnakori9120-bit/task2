import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, test } from 'node:test';
import vercelHandler from '../../api/index.js';
import app from '../app.js';
import { requireRole } from '../middleware/authMiddleware.js';
import {
  ACTION_STATUS_TRANSITIONS,
  validateActionStatusUpdate,
  validateAdminGrievanceUpdate,
  validateCreateGrievance,
  validateDocumentId,
  validatePaginationQuery,
} from '../validators/grievanceValidators.js';

let server;
let baseUrl;

before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

async function apiRequest(method, path, body, headers = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body:
      body === undefined
        ? undefined
        : typeof body === 'string'
          ? body
          : JSON.stringify(body),
  });
  const json = await res.json();
  return { status: res.status, json, headers: res.headers };
}

describe('GrievanceIQ AI Backend Security & Validation Suite', () => {
  test('GET /api/health returns 200 with Helmet and RateLimit headers', async () => {
    const { status, json, headers } = await apiRequest('GET', '/api/health');
    assert.equal(status, 200);
    assert.equal(json.ok, true);
    assert.equal(headers.get('x-content-type-options'), 'nosniff');
    assert.equal(headers.get('x-powered-by'), null);
    assert.ok(headers.get('ratelimit-limit'));
  });

  test('CORS blocks disallowed origins with 403 CORS_FORBIDDEN', async () => {
    const { status, json } = await apiRequest('GET', '/api/health', undefined, {
      Origin: 'https://untrusted-attacker.example.com',
    });
    assert.equal(status, 403);
    assert.equal(json.error.code, 'CORS_FORBIDDEN');
  });

  test('All protected routes reject unauthenticated requests with 401 before validation', async () => {
    const endpoints = [
      ['GET', '/api/auth/me'],
      ['GET', '/api/auth/users'],
      ['PATCH', '/api/auth/profile', { displayName: 'New Name' }],
      ['GET', '/api/grievances'],
      ['GET', '/api/grievances/!!'],
      ['POST', '/api/grievances', { title: 'ab' }],
      ['PATCH', '/api/grievances/GRV-101', { status: 'Resolved' }],
      ['DELETE', '/api/grievances/GRV-101'],
      ['GET', '/api/clusters'],
      ['GET', '/api/clusters/CLU-101'],
      ['PATCH', '/api/actions/ACT-101', { status: 'Completed' }],
      ['GET', '/api/departments'],
      ['POST', '/api/departments', { name: 'Ops', description: 'Operations' }],
      ['GET', '/api/notifications'],
      ['GET', '/api/analytics/summary'],
      ['POST', '/api/ai/analyze-grievance/GRV-101'],
      ['POST', '/api/ai/approve-recommendation/GRV-101'],
      ['POST', '/api/ai/insights', { question: 'top issues?' }],
    ];

    for (const [method, path, body] of endpoints) {
      const { status, json } = await apiRequest(method, path, body);
      assert.equal(status, 401, `Expected 401 for ${method} ${path}`);
      assert.equal(json.ok, false);
      assert.equal(json.error.code, 'AUTH_REQUIRED');
    }
  });

  test('requireRole enforces RBAC and blocks citizens from admin/officer endpoints', () => {
    const adminOrOfficer = requireRole('admin', 'officer');

    let citizenError = null;
    adminOrOfficer({ user: { uid: 'u1', role: 'citizen' } }, {}, (err) => {
      citizenError = err;
    });
    assert.equal(citizenError?.statusCode, 403);
    assert.equal(citizenError?.code, 'FORBIDDEN');

    let adminError = 'unset';
    adminOrOfficer({ user: { uid: 'u2', role: 'admin' } }, {}, (err) => {
      adminError = err;
    });
    assert.equal(adminError, undefined);

    let officerError = 'unset';
    adminOrOfficer({ user: { uid: 'u3', role: 'officer' } }, {}, (err) => {
      officerError = err;
    });
    assert.equal(officerError, undefined);
  });

  test('Upload validator blocks SVG XSS and spoofed PNG magic bytes while allowing valid PNG', () => {
    assert.throws(
      () =>
        validateCreateGrievance({
          title: 'Valid grievance title',
          description: 'Valid grievance description for testing.',
          department: 'Logistics',
          category: 'Packaging',
          attachment: {
            name: 'evil.svg',
            mimeType: 'image/svg+xml',
            dataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
          },
        }),
      (err) =>
        err?.code === 'VALIDATION_ERROR' &&
        /attachment\.mimeType/.test(err?.details?.[0] ?? '')
    );

    // Spoofed base64 text pretending to be PNG
    assert.throws(
      () =>
        validateCreateGrievance({
          title: 'Valid grievance title',
          description: 'Valid grievance description for testing.',
          department: 'Logistics',
          category: 'Packaging',
          attachment: {
            name: 'fake.png',
            mimeType: 'image/png',
            dataUrl: 'data:image/png;base64,SGVsbG9Xb3JsZFRoaXNJc05vdFBORw==',
          },
        }),
      (err) =>
        err?.code === 'VALIDATION_ERROR' &&
        /do not match a valid PNG, JPEG, or WEBP/.test(err?.details?.[0] ?? '')
    );

    // Valid PNG magic-byte header (89 50 4E 47 0D 0A 1A 0A)
    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]).toString('base64');

    const parsed = validateCreateGrievance({
      title: 'Valid grievance title',
      description: 'Valid grievance description for testing.',
      department: 'Logistics',
      category: 'Packaging',
      role: 'admin', // Attempted privilege escalation field must be ignored
      attachment: {
        name: '../../photo.png',
        mimeType: 'image/png',
        dataUrl: `data:image/png;base64,${validPng}`,
      },
    });

    assert.equal(parsed.role, undefined);
    assert.equal(parsed.attachment.name, '____photo.png');
  });

  test('Validators reject invalid IDs, pagination limits, invalid coordinates, and invalid status transitions', () => {
    assert.throws(() => validateDocumentId('!!'), /3-128 characters/);
    assert.throws(() => validatePaginationQuery({ limit: 999 }), /between 1 and 50/);
    assert.throws(() => validateAdminGrievanceUpdate({}), /At least one updatable/);
    assert.doesNotThrow(() =>
      validateAdminGrievanceUpdate({ status: 'In Progress' })
    );
    assert.doesNotThrow(() =>
      validateAdminGrievanceUpdate({ status: 'Rejected' })
    );
    assert.throws(
      () =>
        validateCreateGrievance({
          title: 'Valid title here',
          description: 'Valid grievance description for coordinate test.',
          department: 'Logistics',
          category: 'Shipping',
          coordinates: { lat: 120, lng: 72.87 },
        }),
      (err) =>
        err?.code === 'VALIDATION_ERROR' &&
        /coordinates\.lat/.test(err?.details?.[0] ?? '')
    );
    assert.throws(
      () => validateActionStatusUpdate({ status: 'Unknown' }),
      /status is required/
    );
    assert.equal(ACTION_STATUS_TRANSITIONS.Completed.includes('Completed'), false);
  });

  test('Unknown routes return 404 and malformed JSON returns 400', async () => {
    const notFound = await apiRequest('GET', '/api/does-not-exist');
    assert.equal(notFound.status, 404);
    assert.equal(notFound.json.error.code, 'NOT_FOUND');

    const badJson = await apiRequest('POST', '/api/grievances', '{bad-json');
    assert.equal(badJson.status, 400);
    assert.equal(badJson.json.error.code, 'INVALID_JSON');
  });

  test('Vercel serverless wrapper handles multi-IP proxy headers cleanly', async () => {
    assert.equal(typeof vercelHandler, 'function');
    assert.equal(vercelHandler.length, 2);

    const serverlessSim = http.createServer((req, res) => vercelHandler(req, res));
    await new Promise((resolve) => serverlessSim.listen(0, '127.0.0.1', resolve));
    try {
      const port = serverlessSim.address().port;
      const res = await fetch(`http://127.0.0.1:${port}/api/health`, {
        headers: {
          'x-forwarded-for': '203.0.113.10, 10.0.0.1',
          forwarded: 'for=203.0.113.10;proto=https',
        },
      });
      const data = await res.json();
      assert.equal(res.status, 200);
      assert.equal(data.ok, true);
    } finally {
      await new Promise((resolve) => serverlessSim.close(resolve));
    }
  });
});
