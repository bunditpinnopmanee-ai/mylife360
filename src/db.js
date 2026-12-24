/**
 * MyLife 360 — Structured Local Storage Engine (IndexedDB + In-Memory Fallback for Node Tests)
 *
 * Features:
 * - Structured IndexedDB schema (v2) with 14 object stores and indexes
 * - Automatic non-destructive migration from legacy v1 localStorage ('mylife360_v1')
 * - Initial authentic seed population on first run
 * - Validated JSON Export & Import backup with schema integrity verification
 */

import { APP_VERSION, DB_NAME, DB_VERSION, LEGACY_LOCALSTORAGE_KEY } from './config.js';
import { buildInitialSeedBundle } from './seed.js';
import { uid, toISODate } from './utils.js';

export const STORES = [
  'meta',                  // key: id (profile, business_config, integration_settings, scorecard_state)
  'schedule_templates',    // key: id (weekday blocks & evening/weekend blocks)
  'calendar_events',       // key: id, index: date, category
  'tasks',                 // key: id, index: category, status
  'vacations',             // key: id
  'health_metrics',        // key: id, index: date
  'workouts',              // key: id, index: date
  'blood_tests',           // key: id, index: testDate
  'meals',                 // key: id, index: date
  'business_goals',        // key: id
  'business_checklist',    // key: id
  'business_tasks',        // key: id, index: assignee, status
  'business_leads',        // key: id, index: stage
  'business_financials',   // key: id, index: month
  'business_reviews',      // key: id, index: weekStart
  'discover_cache',        // key: id, index: category
  'discover_saved'         // key: id (favorites, date_night, group_outing, family_plan, completed)
];

class MemoryAdapter {
  constructor() {
    this.map = new Map(STORES.map((s) => [s, new Map()]));
  }
  async getAll(store) {
    return Array.from(this.map.get(store).values()).map((v) => structuredClone(v));
  }
  async get(store, id) {
    const val = this.map.get(store).get(id);
    return val ? structuredClone(val) : null;
  }
  async put(store, record) {
    if (!record || !record.id) throw new Error(`Record in ${store} requires an 'id' field`);
    this.map.get(store).set(record.id, structuredClone(record));
    return record;
  }
  async putMany(store, records) {
    for (const r of records) await this.put(store, r);
  }
  async delete(store, id) {
    this.map.get(store).delete(id);
  }
  async clearStore(store) {
    this.map.get(store).clear();
  }
  async clearAll() {
    for (const s of STORES) this.map.get(s).clear();
  }
}

class IndexedDBAdapter {
  constructor(db) {
    this.db = db;
  }

  static open() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const name of STORES) {
          if (!db.objectStoreNames.contains(name)) {
            const os = db.createObjectStore(name, { keyPath: 'id' });
            if (['calendar_events', 'health_metrics', 'workouts', 'meals'].includes(name)) {
              os.createIndex('by_date', 'date', { unique: false });
            }
            if (name === 'blood_tests') {
              os.createIndex('by_testDate', 'testDate', { unique: false });
            }
            if (name === 'business_leads') {
              os.createIndex('by_stage', 'stage', { unique: false });
            }
          }
        }
      };
      req.onsuccess = () => resolve(new IndexedDBAdapter(req.result));
      req.onerror = () => reject(req.error);
    });
  }

  tx(store, mode = 'readonly') {
    return this.db.transaction(store, mode).objectStore(store);
  }

  getAll(store) {
    return new Promise((resolve, reject) => {
      const req = this.tx(store, 'readonly').getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  get(store, id) {
    return new Promise((resolve, reject) => {
      const req = this.tx(store, 'readonly').get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  put(store, record) {
    return new Promise((resolve, reject) => {
      if (!record || !record.id) {
        reject(new Error(`Record in ${store} requires an 'id' field`));
        return;
      }
      const req = this.tx(store, 'readwrite').put(record);
      req.onsuccess = () => resolve(record);
      req.onerror = () => reject(req.error);
    });
  }

  putMany(store, records) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(store, 'readwrite');
      const os = transaction.objectStore(store);
      for (const rec of records) {
        if (rec && rec.id) os.put(rec);
      }
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  delete(store, id) {
    return new Promise((resolve, reject) => {
      const req = this.tx(store, 'readwrite').delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  clearStore(store) {
    return new Promise((resolve, reject) => {
      const req = this.tx(store, 'readwrite').clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async clearAll() {
    for (const s of STORES) {
      await this.clearStore(s);
    }
  }
}

export class MyLifeDatabase {
  constructor(adapter) {
    this.adapter = adapter;
  }

  static async create({ forceMemory = false } = {}) {
    let adapter;
    if (!forceMemory && typeof indexedDB !== 'undefined') {
      adapter = await IndexedDBAdapter.open();
    } else {
      adapter = new MemoryAdapter();
    }
    const instance = new MyLifeDatabase(adapter);
    await instance.ensureInitialized();
    return instance;
  }

  async ensureInitialized() {
    const initFlag = await this.adapter.get('meta', 'system_init');
    if (initFlag && initFlag.seeded) return;

    const seed = buildInitialSeedBundle();

    await this.adapter.put('meta', seed.profile);
    await this.adapter.put('meta', {
      id: 'business_config',
      ...seed.businessConfig
    });
    await this.adapter.put('meta', {
      id: 'scorecard_state',
      targets: seed.scorecardTargets,
      weeklyScores: {}
    });
    await this.adapter.put('meta', {
      id: 'workout_program',
      sessions: seed.workoutProgram
    });
    await this.adapter.put('meta', {
      id: 'integration_settings',
      googlePlacesApiKey: '',
      googleMapsApiKey: '',
      ticketmasterApiKey: '',
      eventFeedUrl: '',
      firebaseProjectId: '',
      firebaseApiKey: '',
      firebaseAuthToken: '',
      lastCloudSyncAt: null
    });

    const templates = [
      ...seed.weekdaySchedule.map((item, idx) => ({ ...item, templateType: 'weekday', order: idx })),
      ...seed.eveningPlan.map((item, idx) => ({ ...item, templateType: 'evening', order: idx }))
    ];
    await this.adapter.putMany('schedule_templates', templates);
    await this.adapter.put('blood_tests', seed.historicalLab);
    await this.adapter.putMany('business_goals', seed.businessGoals);
    await this.adapter.putMany('business_checklist', seed.improvementChecklist);

    await this.migrateLegacyLocalStorageIfPresent();

    await this.adapter.put('meta', {
      id: 'system_init',
      seeded: true,
      version: APP_VERSION,
      initializedAt: new Date().toISOString()
    });
  }

  async migrateLegacyLocalStorageIfPresent() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(LEGACY_LOCALSTORAGE_KEY);
      if (!raw) return;
      const legacy = JSON.parse(raw);
      if (!legacy || typeof legacy !== 'object') return;

      if (Array.isArray(legacy.activities)) {
        for (const a of legacy.activities) {
          if (!a || !a.n || !a.d) continue;
          await this.adapter.put('calendar_events', {
            id: a.id || uid('ev'),
            title: String(a.n),
            date: String(a.d),
            startTime: a.t || '19:00',
            endTime: '',
            location: a.p || '',
            category: 'personal',
            recurrence: 'none',
            notes: 'นำเข้าอัตโนมัติจาก MyLife 360 รุ่นเดิม'
          });
        }
      }

      if (Array.isArray(legacy.health)) {
        for (const h of legacy.health) {
          if (!h) continue;
          await this.adapter.put('health_metrics', {
            id: uid('hlth'),
            date: h.date || toISODate(),
            weightKg: h.weight ? Number(h.weight) : null,
            waistInches: h.waist ? Number(h.waist) : null,
            steps: h.steps ? Number(h.steps) : null,
            sleepHours: h.sleep ? Number(h.sleep) : null,
            waterGlasses: null,
            systolic: null,
            diastolic: null
          });
        }
      }

      if (Array.isArray(legacy.labs)) {
        for (const l of legacy.labs) {
          if (!l) continue;
          await this.adapter.put('blood_tests', {
            id: uid('lab'),
            testDate: l.date || toISODate(),
            isHistoricalBaseline: false,
            totalCholesterol: l.tc ? Number(l.tc) : null,
            ldl: l.ldl ? Number(l.ldl) : null,
            hdl: l.hdl ? Number(l.hdl) : null,
            triglycerides: l.tg ? Number(l.tg) : null,
            notes: 'นำเข้าจากข้อมูลเดิม'
          });
        }
      }
    } catch {
      // Ignore corrupt legacy JSON cleanly
    }
  }

  getAll(store) {
    return this.adapter.getAll(store);
  }

  get(store, id) {
    return this.adapter.get(store, id);
  }

  put(store, record) {
    return this.adapter.put(store, record);
  }

  putMany(store, records) {
    return this.adapter.putMany(store, records);
  }

  delete(store, id) {
    return this.adapter.delete(store, id);
  }

  clearStore(store) {
    return this.adapter.clearStore(store);
  }

  async exportBackupPayload({ includeApiSecrets = false } = {}) {
    const storesDump = {};
    for (const store of STORES) {
      let rows = await this.adapter.getAll(store);
      if (store === 'meta' && !includeApiSecrets) {
        rows = rows.map((row) => {
          if (row.id === 'integration_settings') {
            return {
              ...row,
              googlePlacesApiKey: '',
              googleMapsApiKey: '',
              ticketmasterApiKey: '',
              firebaseApiKey: '',
              firebaseAuthToken: ''
            };
          }
          return row;
        });
      }
      storesDump[store] = rows;
    }
    return {
      schema: 'mylife360_backup_v2',
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      stores: storesDump
    };
  }

  async importBackupPayload(payload) {
    if (!payload || typeof payload !== 'object') {
      throw new Error('รูปแบบไฟล์สำรองข้อมูลไม่ถูกต้อง');
    }
    if (payload.schema !== 'mylife360_backup_v2' || !payload.stores || typeof payload.stores !== 'object') {
      throw new Error('ไฟล์นี้ไม่ใช่ข้อมูลสำรอง MyLife 360 v2 ที่รองรับ');
    }

    const existingIntegration = await this.adapter.get('meta', 'integration_settings');
    await this.adapter.clearAll();

    for (const store of STORES) {
      const records = payload.stores[store];
      if (Array.isArray(records) && records.length > 0) {
        const validRecords = records.filter((r) => r && typeof r === 'object' && typeof r.id === 'string');
        await this.adapter.putMany(store, validRecords);
      }
    }

    // Preserve local API keys if imported backup stripped secrets
    const importedIntegration = await this.adapter.get('meta', 'integration_settings');
    if (existingIntegration && (!importedIntegration || !importedIntegration.googlePlacesApiKey)) {
      await this.adapter.put('meta', {
        ...importedIntegration,
        ...existingIntegration
      });
    }

    await this.ensureInitialized();
  }

  async resetToFactoryDefaults() {
    await this.adapter.clearAll();
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(LEGACY_LOCALSTORAGE_KEY);
    }
    await this.ensureInitialized();
  }
}
