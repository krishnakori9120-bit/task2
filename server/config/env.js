import 'dotenv/config';

const DEFAULT_CORS_ORIGINS = ['http://localhost:5173'];

function parseCsvList(rawValue, fallback = []) {
  if (!rawValue) return fallback;
  const parsed = rawValue
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return parsed.length > 0 ? parsed : fallback;
}

function resolveCorsOrigins() {
  const configured = parseCsvList(process.env.CORS_ORIGINS, DEFAULT_CORS_ORIGINS);
  if (process.env.VERCEL_URL) {
    const vercelOrigin = `https://${process.env.VERCEL_URL}`;
    if (!configured.includes(vercelOrigin)) {
      configured.push(vercelOrigin);
    }
  }
  return configured;
}

export const env = {
  port: Number.parseInt(process.env.PORT ?? '3001', 10) || 3001,
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: process.env.NODE_ENV === 'production',
  corsOrigins: resolveCorsOrigins(),
  adminEmails: parseCsvList(process.env.ADMIN_EMAILS, []).map((email) =>
    email.toLowerCase()
  ),
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID?.trim() ?? '',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL?.trim() ?? '',
    privateKey: process.env.FIREBASE_PRIVATE_KEY
      ? process.env.FIREBASE_PRIVATE_KEY.trim()
          .replace(/^["']|["']$/g, '')
          .replace(/\\n/g, '\n')
      : '',
    serviceAccountJson: process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim() ?? '',
    serviceAccountPath:
      process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim() ||
      process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim() ||
      '',
  },
  gemini: {
    apiKey: process.env.GEMINI_API_KEY?.trim() ?? '',
    model: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
  },
};
