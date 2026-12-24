/**
 * MyLife 360 — Optional Firebase Firestore Cloud Backup & Sync Adapter
 *
 * Truthfulness rule:
 * - Never simulates a fake successful connection when credentials are missing.
 * - Uses official Firestore REST v1 endpoint when `firebaseProjectId` and `firebaseApiKey` are provided.
 */

import { getRuntimeIntegrationConfig } from '../config.js';

export function isFirebaseConfigured(integrationSettings = {}) {
  const cfg = getRuntimeIntegrationConfig(integrationSettings);
  return Boolean(cfg.firebaseProjectId && cfg.firebaseApiKey);
}

export async function pushSnapshotToFirestore(db, integrationSettings = {}) {
  const cfg = getRuntimeIntegrationConfig(integrationSettings);
  if (!cfg.firebaseProjectId || !cfg.firebaseApiKey) {
    throw new Error('ยังไม่ได้ตั้งค่า FIREBASE_PROJECT_ID และ FIREBASE_API_KEY ในหน้าตั้งค่า');
  }

  const backup = await db.exportBackupPayload({ includeApiSecrets: false });
  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.firebaseProjectId)}/databases/(default)/documents/mylife360_backups/owner_primary?key=${encodeURIComponent(cfg.firebaseApiKey)}`;

  const headers = { 'Content-Type': 'application/json' };
  if (cfg.firebaseAuthToken) {
    headers.Authorization = `Bearer ${cfg.firebaseAuthToken}`;
  }

  const res = await fetch(endpoint, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      fields: {
        schema: { stringValue: backup.schema },
        version: { stringValue: backup.version },
        exportedAt: { stringValue: backup.exportedAt },
        payloadJson: { stringValue: JSON.stringify(backup) }
      }
    })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Firestore HTTP ${res.status}: ${errText.slice(0, 140) || 'ตรวจสอบสิทธิ์ Firestore Rules หรือ Auth Token'}`);
  }

  return { syncedAt: new Date().toISOString() };
}

export async function pullSnapshotFromFirestore(db, integrationSettings = {}) {
  const cfg = getRuntimeIntegrationConfig(integrationSettings);
  if (!cfg.firebaseProjectId || !cfg.firebaseApiKey) {
    throw new Error('ยังไม่ได้ตั้งค่า FIREBASE_PROJECT_ID และ FIREBASE_API_KEY ในหน้าตั้งค่า');
  }

  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.firebaseProjectId)}/databases/(default)/documents/mylife360_backups/owner_primary?key=${encodeURIComponent(cfg.firebaseApiKey)}`;

  const headers = {};
  if (cfg.firebaseAuthToken) {
    headers.Authorization = `Bearer ${cfg.firebaseAuthToken}`;
  }

  const res = await fetch(endpoint, { headers });
  if (!res.ok) {
    throw new Error(`ไม่พบข้อมูลสำรองบน Firestore หรือไม่มีสิทธิ์เข้าถึง (HTTP ${res.status})`);
  }

  const doc = await res.json();
  const rawJson = doc?.fields?.payloadJson?.stringValue;
  if (!rawJson) {
    throw new Error('เอกสารบน Firestore ไม่มีข้อมูล payloadJson ที่ถูกต้อง');
  }

  const parsed = JSON.parse(rawJson);
  await db.importBackupPayload(parsed);
  return { restoredAt: new Date().toISOString(), backupTimestamp: parsed.exportedAt };
}
