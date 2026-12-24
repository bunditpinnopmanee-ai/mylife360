/**
 * MyLife 360 — Settings, Profile Customization, API Credentials & Data Security Module
 */

import { APP_VERSION } from '../config.js';
import { esc, sanitizeText, clampNumber, toISODate } from '../utils.js';
import {
  isFirebaseConfigured,
  pushSnapshotToFirestore,
  pullSnapshotFromFirestore
} from '../services/firebase-sync.js';

export async function renderSettingsModule(ctx) {
  const { db, container, toast } = ctx;

  const [profile, integration] = await Promise.all([
    db.get('meta', 'owner_profile'),
    db.get('meta', 'integration_settings')
  ]);

  const fbReady = isFirebaseConfigured(integration || {});

  container.innerHTML = `
    <div class="row-wrap" style="margin-bottom:10px">
      <div>
        <div class="eyebrow">PERSONAL CONFIGURATION · SECURITY · BACKUP</div>
        <h2 style="margin:2px 0 0">ตั้งค่าโปรไฟล์ การเชื่อมต่อ API และความปลอดภัยข้อมูล</h2>
      </div>
      <span class="pill">v${esc(APP_VERSION)} · Offline-First</span>
    </div>

    <div class="card">
      <h3>1. ข้อมูลส่วนตัวและเป้าหมายชีวิต (User Profile & Targets)</h3>
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">ย่านที่พักอาศัย (Home)</label>
          <input class="input" id="setHomeArea" value="${esc(profile?.homeArea || 'สำโรง (Samrong)')}">
        </div>
        <div class="form-group">
          <label class="form-label">สถานที่ทำงาน (Workplace)</label>
          <input class="input" id="setWorkplace" value="${esc(profile?.workplace || 'Exchange Tower, อโศก')}">
        </div>
      </div>
      <div class="grid-4">
        <div class="form-group">
          <label class="form-label">เวลาตื่นนอน</label>
          <input type="time" class="input" id="setWake" value="${esc(profile?.wakeTime || '08:30')}">
        </div>
        <div class="form-group">
          <label class="form-label">เวลานอนเป้าหมาย</label>
          <input type="time" class="input" id="setSleep" value="${esc(profile?.sleepTarget || '00:30')}">
        </div>
        <div class="form-group">
          <label class="form-label">ถึงออฟฟิศ</label>
          <input type="time" class="input" id="setArrive" value="${esc(profile?.officeArrival || '10:00')}">
        </div>
        <div class="form-group">
          <label class="form-label">เป้าหมายเลิกงาน</label>
          <input type="time" class="input" id="setDepart" value="${esc(profile?.officeDeparture || '18:30')}">
        </div>
      </div>
      <div class="grid-3">
        <div class="form-group">
          <label class="form-label">เป้าหมายก้าวเดิน/วัน</label>
          <input type="number" min="1000" max="50000" class="input" id="setSteps" value="${esc(profile?.dailyStepsTarget || 8000)}">
        </div>
        <div class="form-group">
          <label class="form-label">เป้าหมายแอโรบิก (นาที/สัปดาห์)</label>
          <input type="number" min="30" max="1000" class="input" id="setAerobic" value="${esc(profile?.weeklyAerobicMinutesTarget || 150)}">
        </div>
        <div class="form-group">
          <label class="form-label">สถานที่ออกกำลังกาย</label>
          <input class="input" id="setGym" value="${esc(profile?.exerciseLocation || 'ฟิตเนสคอนโด')}">
        </div>
      </div>
      <div class="actions-row">
        <button class="btn" id="saveProfileBtn">บันทึกข้อมูลโปรไฟล์</button>
      </div>
    </div>

    <div class="card card-mint">
      <div class="row-wrap">
        <div>
          <div class="eyebrow">ZERO SERVER COST ARCHITECTURE · ฟรี 100%</div>
          <h3 style="margin:4px 0">แอปนี้ทำงานครบทุกฟีเจอร์โดยไม่ต้องเช่าเซิร์ฟเวอร์ (ค่าใช้จ่าย 0 บาท)</h3>
          <div class="muted">ข้อมูลทั้งหมดบันทึกในเครื่อง (IndexedDB) · แผนที่และข้อมูลร้านค้า/สถานที่จริงดึงจาก OpenStreetMap ฟรี · โฮสต์ฟรีผ่าน GitHub Pages / Cloudflare Pages และสร้างไฟล์ Android APK ฟรีผ่าน GitHub Actions</div>
        </div>
        <span class="pill">0 ฿ / เดือน</span>
      </div>
    </div>

    <div class="card">
      <h3>2. สำรองข้อมูล นำเข้าข้อมูล และล้างข้อมูล (Local Backup — ฟรี ไม่ต้องใช้เซิร์ฟเวอร์)</h3>
      <p class="muted" style="margin-top:0">ส่งออกข้อมูลทั้งหมดทั้ง 4 โมดูล (My Life, Health, ATL Business, Discover) เป็นไฟล์ JSON เก็บไว้ในเครื่องหรืออัปโหลดเก็บใน Google Drive ส่วนตัวได้ฟรี</p>
      <div class="actions-row">
        <button class="btn" id="exportJsonBtn">ส่งออกไฟล์สำรอง (Export JSON)</button>
        <label class="btn secondary" style="margin:0;cursor:pointer">
          นำเข้าไฟล์สำรอง (Import JSON)
          <input type="file" id="importJsonInput" accept="application/json" hidden>
        </label>
        <button class="btn danger" id="factoryResetBtn">รีเซ็ตข้อมูลกลับค่าเริ่มต้น</button>
      </div>
    </div>

    <div class="card">
      <details>
        <summary style="cursor:pointer;font-weight:700;font-size:15px">
          3. ตัวเลือกเสริมขั้นสูง: เชื่อมต่อ Cloud Backup ฟรี (Firebase Spark) & API เสริม (ไม่บังคับ)
        </summary>
        <div style="margin-top:12px">
          <div class="notice info">
            <strong>ไม่จำเป็นต้องกรอกส่วนนี้หากต้องการใช้งานแบบไม่พึ่งเซิร์ฟเวอร์:</strong>
            <ul style="margin:6px 0 0;padding-left:18px">
              <li><strong>Firebase Firestore (Spark Plan):</strong> สมัครใช้งานได้ <strong>ฟรี 0 บาท (ไม่ต้องผูกบัตรเครดิต)</strong> หากต้องการสำรองข้อมูลขึ้นคลาวด์</li>
              <li><strong>Ticketmaster Discovery API:</strong> สมัครคีย์ฟรี (5,000 requests/วัน ไม่ต้องผูกบัตร) สำหรับดึงคอนเสิร์ตใหญ่</li>
              <li><strong>Google Places API:</strong> เป็นตัวเลือกเสริมเท่านั้น (ต้องผูกบัญชี Google Cloud — แนะนำให้เว้นว่างไว้หากต้องการใช้งานฟรี 100% โดยใช้ OpenStreetMap แทน)</li>
            </ul>
          </div>

          <div class="grid-2">
            <div class="form-group">
              <label class="form-label">Ticketmaster Discovery API Key (ฟรี — ไม่บังคับ)</label>
              <input type="password" class="input" id="apiTicketmaster" value="${esc(integration?.ticketmasterApiKey || '')}" placeholder="เว้นว่างได้">
            </div>
            <div class="form-group">
              <label class="form-label">Google Places API Key (ไม่แนะนำหากไม่ต้องการผูกบัตร)</label>
              <input type="password" class="input" id="apiGooglePlaces" value="${esc(integration?.googlePlacesApiKey || '')}" placeholder="เว้นว่างได้ (ใช้ OpenStreetMap ฟรีแทน)">
            </div>
          </div>

          <div class="grid-3">
            <div class="form-group">
              <label class="form-label">Firebase Project ID (Spark Plan ฟรี)</label>
              <input class="input" id="apiFbProject" value="${esc(integration?.firebaseProjectId || '')}" placeholder="เว้นว่างได้">
            </div>
            <div class="form-group">
              <label class="form-label">Firebase Web API Key</label>
              <input type="password" class="input" id="apiFbKey" value="${esc(integration?.firebaseApiKey || '')}" placeholder="เว้นว่างได้">
            </div>
            <div class="form-group">
              <label class="form-label">Firebase Auth ID Token (ถ้าตั้ง Rules ล็อกสิทธิ์)</label>
              <input type="password" class="input" id="apiFbToken" value="${esc(integration?.firebaseAuthToken || '')}" placeholder="Optional Bearer JWT">
            </div>
          </div>

          <div class="actions-row">
            <button class="btn secondary" id="saveIntegrationBtn">บันทึกการตั้งค่าเสริมในเครื่อง</button>
            <button class="btn outline" id="pushFirestoreBtn" ${fbReady ? '' : 'disabled'}>☁️ สำรองข้อมูลขึ้น Firestore</button>
            <button class="btn outline" id="pullFirestoreBtn" ${fbReady ? '' : 'disabled'}>⬇️ กู้คืนข้อมูลจาก Firestore</button>
          </div>
          <div class="smallprint" style="margin-top:8px">
            สถานะปัจจุบัน: <strong>${fbReady ? 'เชื่อมต่อ Firebase Firestore (Free Spark) แล้ว' : 'โหมดไร้เซิร์ฟเวอร์ 100% (Local-First · ค่าใช้จ่าย 0 บาท)'}</strong>
            ${integration?.lastCloudSyncAt ? ` · ซิงก์ล่าสุด: ${esc(integration.lastCloudSyncAt)}` : ''}
          </div>
        </div>
      </details>
    </div>
  `;

  container.querySelector('#saveProfileBtn')?.addEventListener('click', async () => {
    const updated = {
      ...profile,
      id: 'owner_profile',
      homeArea: sanitizeText(container.querySelector('#setHomeArea').value, 120) || 'สำโรง',
      workplace: sanitizeText(container.querySelector('#setWorkplace').value, 160) || 'Exchange Tower, อโศก',
      wakeTime: container.querySelector('#setWake').value || '08:30',
      sleepTarget: container.querySelector('#setSleep').value || '00:30',
      officeArrival: container.querySelector('#setArrive').value || '10:00',
      officeDeparture: container.querySelector('#setDepart').value || '18:30',
      dailyStepsTarget: clampNumber(container.querySelector('#setSteps').value, 1000, 100000, 8000),
      weeklyAerobicMinutesTarget: clampNumber(container.querySelector('#setAerobic').value, 30, 2000, 150),
      exerciseLocation: sanitizeText(container.querySelector('#setGym').value, 120) || 'ฟิตเนสคอนโด'
    };
    await db.put('meta', updated);
    toast('บันทึกข้อมูลโปรไฟล์เรียบร้อย');
    renderSettingsModule(ctx);
  });

  container.querySelector('#saveIntegrationBtn')?.addEventListener('click', async () => {
    const updated = {
      ...(integration || {}),
      id: 'integration_settings',
      googlePlacesApiKey: sanitizeText(container.querySelector('#apiGooglePlaces').value, 250),
      ticketmasterApiKey: sanitizeText(container.querySelector('#apiTicketmaster').value, 250),
      firebaseProjectId: sanitizeText(container.querySelector('#apiFbProject').value, 120),
      firebaseApiKey: sanitizeText(container.querySelector('#apiFbKey').value, 250),
      firebaseAuthToken: sanitizeText(container.querySelector('#apiFbToken').value, 2000)
    };
    await db.put('meta', updated);
    toast('บันทึกการตั้งค่า API ในเครื่องเรียบร้อย');
    renderSettingsModule(ctx);
  });

  container.querySelector('#pushFirestoreBtn')?.addEventListener('click', async () => {
    try {
      toast('กำลังสำรองข้อมูลขึ้น Firebase Firestore...');
      const latestInt = await db.get('meta', 'integration_settings');
      const res = await pushSnapshotToFirestore(db, latestInt);
      await db.put('meta', { ...latestInt, lastCloudSyncAt: res.syncedAt });
      toast('สำรองข้อมูลขึ้น Firestore สำเร็จ');
      renderSettingsModule(ctx);
    } catch (err) {
      toast(err.message);
    }
  });

  container.querySelector('#pullFirestoreBtn')?.addEventListener('click', async () => {
    try {
      toast('กำลังดึงข้อมูลสำรองจาก Firestore...');
      const latestInt = await db.get('meta', 'integration_settings');
      await pullSnapshotFromFirestore(db, latestInt);
      toast('กู้คืนข้อมูลจาก Firestore สำเร็จ');
      renderSettingsModule(ctx);
    } catch (err) {
      toast(err.message);
    }
  });

  container.querySelector('#exportJsonBtn')?.addEventListener('click', async () => {
    const payload = await db.exportBackupPayload({ includeApiSecrets: false });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mylife360-backup-${toISODate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('ส่งออกไฟล์สำรองข้อมูลเรียบร้อย');
  });

  container.querySelector('#importJsonInput')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        await db.importBackupPayload(parsed);
        toast('นำเข้าข้อมูลสำรองสำเร็จ');
        renderSettingsModule(ctx);
      } catch (err) {
        toast(`นำเข้าไม่สำเร็จ: ${err.message}`);
      }
    };
    reader.readAsText(file);
  });

  container.querySelector('#factoryResetBtn')?.addEventListener('click', () => {
    ctx.openModal(`
      <h3 style="margin-top:0;color:var(--red)">ยืนยันการรีเซ็ตข้อมูลทั้งหมด?</h3>
      <p class="muted">ข้อมูลนัดหมาย สุขภาพ เคสธุรกิจ ATL และรายการโปรดที่บันทึกไว้ในเครื่องนี้จะถูกลบและกลับสู่ค่าเริ่มต้น (แนะนำให้ Export JSON สำรองไว้ก่อน)</p>
      <div class="actions-row" style="justify-content:flex-end">
        <button class="btn outline" id="cancelResetBtn">ยกเลิก</button>
        <button class="btn danger" id="confirmResetBtn">ยืนยันรีเซ็ตข้อมูล</button>
      </div>
    `, (modalEl) => {
      modalEl.querySelector('#cancelResetBtn')?.addEventListener('click', ctx.closeModal);
      modalEl.querySelector('#confirmResetBtn')?.addEventListener('click', async () => {
        await db.resetToFactoryDefaults();
        ctx.closeModal();
        toast('รีเซ็ตข้อมูลกลับสู่ค่าเริ่มต้นแล้ว');
        renderSettingsModule(ctx);
      });
    });
  });
}
