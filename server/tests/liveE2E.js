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
      '[Live E2E Blocked] Missing required live credentials in .env (Firebase Admin SDK, VITE_FIREBASE_API_KEY, or GEMINI_API_KEY).'
    );
    process.exit(1);
  }

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const suffix = Date.now();
  const citizenEmail = `e2e-citizen-${suffix}@grievanceiq.test`;
  const adminEmail = `e2e-admin-${suffix}@grievanceiq.test`;
  const testPassword = `TestPass!${suffix}`;

  let citizenUser = null;
  let adminUser = null;
  let createdGrievanceId = null;
  let createdClusterId = null;

  try {
    // 1. Health check
    const healthRes = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
    assert.equal(healthRes.ok, true);
    assert.equal(healthRes.firebase.status, 'connected');
    assert.equal(healthRes.gemini.status, 'ready');
    console.log('1. /api/health connected (Firestore + Gemini ready)');

    // 2. Create temporary Firebase Auth users
    citizenUser = await auth.createUser({
      email: citizenEmail,
      password: testPassword,
      displayName: 'E2E Citizen',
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
    const adminToken = await signInWithPassword(
      webApiKey,
      adminEmail,
      testPassword
    );
    console.log('2. Firebase Auth Email/Password login verified for Citizen & Admin');

    // 3. RBAC rejection for citizen on admin route
    const forbiddenRes = await fetch(`${baseUrl}/api/clusters`, {
      headers: { Authorization: `Bearer ${citizenToken}` },
    });
    assert.equal(forbiddenRes.status, 403);
    console.log('3. RBAC verified: Citizen blocked from admin endpoint (403)');

    // 4. Citizen submits grievance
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
        location: 'Mumbai',
      }),
    });
    const createdJson = await createRes.json();
    assert.equal(createRes.status, 201);
    createdGrievanceId = createdJson.data.id;
    console.log(`4. Grievance created in Firestore: ${createdGrievanceId}`);

    // 5. Gemini AI analyzes grievance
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
    console.log('5. Gemini AI analysis verified with structured output');

    // 6. Admin approves AI recommendation (creates/links cluster + action_logs)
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
    console.log(`6. Human-in-the-loop AI approval linked cluster: ${createdClusterId}`);

    // 7. Admin assigns officer & updates status
    const patchRes = await fetch(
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
          status: 'Action Assigned',
          adminRemark: 'Reconciliation job queued.',
        }),
      }
    );
    assert.equal(patchRes.status, 200);
    console.log('7. Admin assignment & status update saved');

    // 8. Citizen verifies updated status and notification
    const tracked = await fetch(
      `${baseUrl}/api/grievances/${createdGrievanceId}`,
      { headers: { Authorization: `Bearer ${citizenToken}` } }
    ).then((r) => r.json());
    assert.equal(tracked.data.status, 'Action Assigned');

    const notifs = await fetch(`${baseUrl}/api/notifications`, {
      headers: { Authorization: `Bearer ${citizenToken}` },
    }).then((r) => r.json());
    assert.ok(notifs.data.length >= 1);
    console.log('8. Citizen tracked updated status & received notification');

    // 9. Delete CRUD cleanup via API
    const delRes = await fetch(
      `${baseUrl}/api/grievances/${createdGrievanceId}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    assert.equal(delRes.status, 200);
    createdGrievanceId = null;
    console.log('9. Delete CRUD operation verified');
  } finally {
    // Cleanup temporary test records
    if (createdGrievanceId) {
      await db.collection('grievances').doc(createdGrievanceId).delete().catch(() => {});
    }
    if (createdClusterId) {
      await db.collection('clusters').doc(createdClusterId).delete().catch(() => {});
    }
    if (citizenUser) {
      const notifSnap = await db
        .collection('notifications')
        .where('userId', '==', citizenUser.uid)
        .get()
        .catch(() => ({ docs: [] }));
      for (const doc of notifSnap.docs) {
        await doc.ref.delete().catch(() => {});
      }
      await db.collection('users').doc(citizenUser.uid).delete().catch(() => {});
      await auth.deleteUser(citizenUser.uid).catch(() => {});
    }
    if (adminUser) {
      await db.collection('users').doc(adminUser.uid).delete().catch(() => {});
      await auth.deleteUser(adminUser.uid).catch(() => {});
    }
    await new Promise((resolve) => server.close(resolve));
  }

  console.log('ALL LIVE E2E INTEGRATION CHECKS PASSED.');
}

runLiveE2E().catch((err) => {
  console.error('[Live E2E Error]', err);
  process.exit(1);
});
