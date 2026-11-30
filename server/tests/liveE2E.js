import assert from 'node:assert/strict';
import http from 'node:http';
import 'dotenv/config';
import app from '../app.js';
import { getFirebaseAuth, getFirestoreDb } from '../config/firebase.js';

async function signInWithPassword(apiKey, email, password) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || 'Sign-in failed');
  }
  return data.idToken;
}

async function runLiveE2E() {
  const db = getFirestoreDb();
  const auth = getFirebaseAuth();
  const webApiKey = process.env.VITE_FIREBASE_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  if (!db || !auth || !webApiKey || !geminiKey) {
    console.error(
      '[Live E2E Blocked] Missing required live credentials (Firebase Admin SDK, VITE_FIREBASE_API_KEY, or GEMINI_API_KEY).'
    );
    process.exit(1);
  }

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const suffix = Date.now();
  const citizenEmail = `e2e-citizen-${suffix}@grievanceiq.test`;
  const citizenBEmail = `e2e-citizen-b-${suffix}@grievanceiq.test`;
  const adminEmail = `e2e-admin-${suffix}@grievanceiq.test`;
  const testPassword = `TestPass!${suffix}`;

  let citizenUser = null;
  let citizenBUser = null;
  let adminUser = null;
  let createdGrievanceId = null;
  let createdClusterId = null;
  const createdLogIds = [];

  try {
    // 1. Health check
    const healthRes = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
    assert.equal(healthRes.ok, true);
    assert.equal(healthRes.firebase.status, 'connected');
    assert.equal(healthRes.gemini.status, 'ready');
    console.log('PASS 1: /api/health connected (Firestore + Gemini ready)');

    // 2. Invalid login test against real Firebase Auth
    await assert.rejects(
      () => signInWithPassword(webApiKey, citizenEmail, 'WrongPass!999'),
      /INVALID_LOGIN_CREDENTIALS|EMAIL_NOT_FOUND/
    );
    console.log('PASS 2: Invalid login rejected by Firebase Auth');

    // 3. Create isolated temporary Firebase Auth users (Citizen A, Citizen B, Admin)
    citizenUser = await auth.createUser({
      email: citizenEmail,
      password: testPassword,
      displayName: 'E2E Citizen A',
    });
    citizenBUser = await auth.createUser({
      email: citizenBEmail,
      password: testPassword,
      displayName: 'E2E Citizen B',
    });
    adminUser = await auth.createUser({
      email: adminEmail,
      password: testPassword,
      displayName: 'E2E Admin',
    });

    await db.collection('users').doc(adminUser.uid).set({
      uid: adminUser.uid,
      email: adminEmail,
      displayName: 'E2E Admin',
      role: 'admin',
      department: 'Operations',
      notificationsEnabled: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const citizenToken = await signInWithPassword(
      webApiKey,
      citizenEmail,
      testPassword
    );
    const citizenBToken = await signInWithPassword(
      webApiKey,
      citizenBEmail,
      testPassword
    );
    const adminToken = await signInWithPassword(
      webApiKey,
      adminEmail,
      testPassword
    );
    console.log('PASS 3: Citizen & Admin Firebase Auth login verified');

    // 4. RBAC rejection for citizen on admin routes
    const forbiddenRes = await fetch(`${baseUrl}/api/clusters`, {
      headers: { Authorization: `Bearer ${citizenToken}` },
    });
    assert.equal(forbiddenRes.status, 403);
    console.log('PASS 4: RBAC verified (Citizen blocked from admin endpoint 403)');

    // 5. Citizen submits grievance with GPS coordinates & valid PNG attachment
    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]).toString('base64');

    const createRes = await fetch(`${baseUrl}/api/grievances`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizenToken}`,
      },
      body: JSON.stringify({
        title: 'E2E Test: Refund delayed after order cancellation',
        description:
          'Cancelled order #99102 four days ago and the refund webhook never updated my status.',
        department: 'Billing & Refunds',
        category: 'Refund Delay',
        severity: 'High',
        location: 'Mumbai Hub',
        coordinates: { lat: 19.076, lng: 72.8777, accuracy: 25 },
        attachment: {
          name: 'evidence.png',
          mimeType: 'image/png',
          dataUrl: `data:image/png;base64,${validPng}`,
        },
      }),
    });
    const createdJson = await createRes.json();
    assert.equal(createRes.status, 201);
    createdGrievanceId = createdJson.data.id;
    assert.equal(createdJson.data.coordinates.lat, 19.076);
    console.log(`PASS 5: Grievance saved in Firestore (${createdGrievanceId})`);

    // 6. Ownership isolation: Citizen B cannot read Citizen A's grievance
    const snoopRes = await fetch(
      `${baseUrl}/api/grievances/${createdGrievanceId}`,
      { headers: { Authorization: `Bearer ${citizenBToken}` } }
    );
    assert.equal(snoopRes.status, 403);
    console.log('PASS 6: Citizen ownership isolation verified (403)');

    // 7. Live Gemini AI analysis
    const aiRes = await fetch(
      `${baseUrl}/api/ai/analyze-grievance/${createdGrievanceId}`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    const aiJson = await aiRes.json();
    assert.equal(aiRes.status, 200);
    assert.ok(aiJson.data.suggestedDepartment);
    assert.ok(aiJson.data.rootCauseHypothesis);
    assert.equal(aiJson.data.requiresHumanApproval, true);
    console.log(`PASS 7: Live Gemini AI analysis verified (${aiJson.data.model})`);

    // 8. Admin approves AI recommendation (creates cluster + action_logs)
    const approveRes = await fetch(
      `${baseUrl}/api/ai/approve-recommendation/${createdGrievanceId}`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    const approveJson = await approveRes.json();
    assert.equal(approveRes.status, 200);
    createdClusterId = approveJson.data.clusterId;
    assert.ok(createdClusterId);
    console.log(`PASS 8: Human-in-the-loop AI approval linked cluster (${createdClusterId})`);

    // 9. Admin assigns officer, sets In Progress, then Resolved with resolution remarks
    const patchInProg = await fetch(
      `${baseUrl}/api/grievances/${createdGrievanceId}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          department: 'Billing & Refunds',
          assignedOfficer: 'E2E Officer',
          status: 'In Progress',
          adminRemark: 'Investigating gateway webhook timeout.',
        }),
      }
    );
    assert.equal(patchInProg.status, 200);

    const patchResolved = await fetch(
      `${baseUrl}/api/grievances/${createdGrievanceId}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          status: 'Resolved',
          adminRemark: 'Refund processed and reconciliation job deployed.',
        }),
      }
    );
    assert.equal(patchResolved.status, 200);
    console.log('PASS 9: Admin assignment, In Progress & Resolved updates saved');

    // 10. Citizen views updated resolution status, remarks & notifications
    const tracked = await fetch(
      `${baseUrl}/api/grievances/${createdGrievanceId}`,
      { headers: { Authorization: `Bearer ${citizenToken}` } }
    ).then((r) => r.json());
    assert.equal(tracked.data.status, 'Resolved');
    assert.equal(
      tracked.data.adminRemark,
      'Refund processed and reconciliation job deployed.'
    );

    const notifs = await fetch(`${baseUrl}/api/notifications`, {
      headers: { Authorization: `Bearer ${citizenToken}` },
    }).then((r) => r.json());
    assert.ok(notifs.data.length >= 2);

    // 11. Analytics summary reflects live DB state
    const analytics = await fetch(`${baseUrl}/api/analytics/summary`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    }).then((r) => r.json());
    assert.equal(analytics.ok, true);
    assert.ok(analytics.data.totals.total >= 1);
    console.log('PASS 10: Citizen resolution view, notifications & real-DB analytics verified');

    // 12. Delete CRUD operation via API
    const delRes = await fetch(
      `${baseUrl}/api/grievances/${createdGrievanceId}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    assert.equal(delRes.status, 200);
    createdGrievanceId = null;
    console.log('PASS 11: Delete CRUD operation verified');
  } finally {
    // Cleanup ONLY isolated test records created by this run
    if (createdGrievanceId) {
      await db.collection('grievances').doc(createdGrievanceId).delete().catch(() => {});
    }
    if (createdClusterId) {
      const logSnap = await db
        .collection('action_logs')
        .where('clusterId', '==', createdClusterId)
        .get()
        .catch(() => ({ docs: [] }));
      for (const d of logSnap.docs) {
        createdLogIds.push(d.id);
        await d.ref.delete().catch(() => {});
      }
      await db.collection('clusters').doc(createdClusterId).delete().catch(() => {});
    }
    for (const u of [citizenUser, citizenBUser, adminUser]) {
      if (!u) continue;
      const notifSnap = await db
        .collection('notifications')
        .where('userId', '==', u.uid)
        .get()
        .catch(() => ({ docs: [] }));
      for (const doc of notifSnap.docs) {
        await doc.ref.delete().catch(() => {});
      }
      await db.collection('users').doc(u.uid).delete().catch(() => {});
      await auth.deleteUser(u.uid).catch(() => {});
    }
    await new Promise((resolve) => server.close(resolve));
  }

  console.log('ALL 11 LIVE E2E INTEGRATION CHECKS PASSED & CLEANED UP.');
}

runLiveE2E().catch((err) => {
  console.error('[Live E2E Error]', err);
  process.exit(1);
});
