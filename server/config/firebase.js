import fs from 'node:fs';
import path from 'node:path';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { env } from './env.js';

let cachedApp = null;
let cachedDb = null;
let cachedAuth = null;
let initError = null;

function parseServiceAccountObject(parsed, sourceLabel) {
  if (parsed?.project_id && parsed?.client_email && parsed?.private_key) {
    return {
      projectId: parsed.project_id,
      clientEmail: parsed.client_email,
      privateKey: String(parsed.private_key).replace(/\\n/g, '\n'),
    };
  }
  return { error: `${sourceLabel} is missing required keys.` };
}

function resolveCredentials() {
  const {
    projectId,
    clientEmail,
    privateKey,
    serviceAccountJson,
    serviceAccountPath,
  } = env.firebase;

  if (serviceAccountPath) {
    try {
      const resolvedPath = path.resolve(process.cwd(), serviceAccountPath);
      const raw = fs.readFileSync(resolvedPath, 'utf8');
      return parseServiceAccountObject(
        JSON.parse(raw),
        'FIREBASE_SERVICE_ACCOUNT_PATH'
      );
    } catch {
      return {
        error: 'Unable to read valid JSON from FIREBASE_SERVICE_ACCOUNT_PATH.',
      };
    }
  }

  if (serviceAccountJson) {
    try {
      return parseServiceAccountObject(
        JSON.parse(serviceAccountJson),
        'FIREBASE_SERVICE_ACCOUNT_JSON'
      );
    } catch {
      return { error: 'FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON.' };
    }
  }

  if (projectId && clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }

  // Local dev fallback: auto-detect ignored ./serviceAccountKey.json if present
  const defaultLocalPath = path.resolve(process.cwd(), 'serviceAccountKey.json');
  if (fs.existsSync(defaultLocalPath)) {
    try {
      const raw = fs.readFileSync(defaultLocalPath, 'utf8');
      return parseServiceAccountObject(
        JSON.parse(raw),
        'serviceAccountKey.json'
      );
    } catch {
      return {
        error: 'Unable to parse local serviceAccountKey.json.',
      };
    }
  }

  return null;
}

export function getFirebaseApp() {
  if (cachedApp) return cachedApp;
  if (initError) return null;

  const credentials = resolveCredentials();
  if (!credentials) {
    return null;
  }

  if (credentials.error) {
    initError = credentials.error;
    return null;
  }

  try {
    cachedApp =
      getApps().length > 0
        ? getApps()[0]
        : initializeApp({
            credential: cert({
              projectId: credentials.projectId,
              clientEmail: credentials.clientEmail,
              privateKey: credentials.privateKey,
            }),
          });
    return cachedApp;
  } catch (err) {
    initError =
      err instanceof Error ? err.message : 'Firebase initialization failed.';
    return null;
  }
}

export function getFirestoreDb() {
  if (cachedDb) return cachedDb;
  const app = getFirebaseApp();
  if (!app) return null;
  cachedDb = getFirestore(app);
  return cachedDb;
}

export function getFirebaseAuth() {
  if (cachedAuth) return cachedAuth;
  const app = getFirebaseApp();
  if (!app) return null;
  cachedAuth = getAuth(app);
  return cachedAuth;
}

export async function getFirebaseHealth() {
  const db = getFirestoreDb();

  if (!db) {
    if (initError) {
      return {
        configured: false,
        status: 'error',
        message:
          'Firebase configuration error. Verify server environment variables.',
      };
    }

    return {
      configured: false,
      status: 'not_configured',
      message:
        'Firebase credentials not set yet. Add FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY to .env.',
    };
  }

  try {
    await db.listCollections();
    return {
      configured: true,
      status: 'connected',
      message: 'Firebase Firestore connection verified.',
    };
  } catch {
    return {
      configured: true,
      status: 'error',
      message: 'Unable to reach Firebase Firestore with current credentials.',
    };
  }
}
