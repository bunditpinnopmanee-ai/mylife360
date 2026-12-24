/**
 * MyLife 360 — Module B: Health, Fitness, Lipid Dashboard & Nutrition
 *
 * Strict compliance:
 * - Stores user-provided historical lipid values (TC 272, LDL 176, HDL 95, TG 103 mg/dL)
 *   clearly labeled as historical baseline with editable test date.
 * - Never diagnoses diseases or replaces professional medical advice.
 */

import {
  uid,
  esc,
  sanitizeText,
  clampNumber,
  toISODate,
  calculateWeeklyHealthSummary
} from '../utils.js';

const state = {
  subTab: 'overview' // 'overview' | 'workouts' | 'lipids' | 'nutrition' | 'reminders'
};

const MEAL_TAGS = [
  'ไฟเบอร์สูง / ผัก-ข้าวกล้อง',
  'โปรตีนลีน / ปลาโอเมก้า-3',
  'เลี่ยงของทอด / ไขมันอิ่มตัวต่ำ',
  'ลดหวาน / น้ำตาลต่ำ',
  'มื้อสังสรรค์ / บุฟเฟต์'
];

export async function renderHealthModule(ctx) {
  const { db, container } = ctx;
  const todayIso = toISODate();

  const [profile, healthMetrics, workouts, workoutProgramDoc, bloodTests, meals] = await Promise.all([
    db.get('meta', 'owner_profile'),
    db.getAll('health_metrics'),
    db.getAll('workouts'),
    db.get('meta', 'workout_program'),
    db.getAll('blood_tests'),
    db.getAll('meals')
  ]);

  const sortedMetrics = healthMetrics.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const todayMetric = sortedMetrics.find((m) => m.date === todayIso) || {
    id: `hlth_${todayIso}`,
    date: todayIso,
    weightKg: null,
    waistInches: null,
    steps: 0,
    sleepHours: null,
    waterGlasses: 0,
    systolic: null,
    diastolic: null,
    pulse: null
  };

  const weeklySummary = calculateWeeklyHealthSummary(workouts, healthMetrics, todayIso);
  const sortedLabs = bloodTests.slice().sort((a, b) => String(b.testDate).localeCompare(String(a.testDate)));
  const latestLab = sortedLabs[0] || null;

  container.innerHTML = `
    <div class="row-wrap" style="margin-bottom:6px">
      <div>
        <div class="eyebrow">MODULE B · PERSONAL HEALTH & LIFESTYLE TRACKING</div>
        <h2 style="margin:2px 0 0">Health · สุขภาพ การออกกำลังกาย และโภชนาการ</h2>
      </div>
      <span class="pill">เป้าหมาย 8,000+ ก้าว/วัน</span>
    </div>

    <div class="notice">
      <strong>ข้อควรทราบด้านสุขภาพ:</strong> ข้อมูลและกราฟในแอปนี้มีไว้เพื่อบันทึกสถิติและติดตามแนวโน้มพฤติกรรมสุขภาพส่วนบุคคลเท่านั้น <strong>ไม่ใช่การวินิจฉัยโรค</strong> และไม่สามารถทดแทนคำแนะนำหรือการรักษาจากแพทย์ได้
    </div>

    <div class="subnav">
      <button class="subnav-btn ${state.subTab === 'overview' ? 'active' : ''}" data-hsub="overview">บันทึกประจำวัน & ความดัน</button>
      <button class="subnav-btn ${state.subTab === 'workouts' ? 'active' : ''}" data-hsub="workouts">โปรแกรมออกกำลังกาย (${weeklySummary.aerobicMinutes}/150 นาที)</button>
      <button class="subnav-btn ${state.subTab === 'lipids' ? 'active' : ''}" data-hsub="lipids">ผลตรวจเลือด & คอเลสเตอรอล</button>
      <button class="subnav-btn ${state.subTab === 'nutrition' ? 'active' : ''}" data-hsub="nutrition">อาหาร & น้ำดื่ม</button>
      <button class="subnav-btn ${state.subTab === 'reminders' ? 'active' : ''}" data-hsub="reminders">แจ้งเตือนลุกเดิน & ฟิตเนส</button>
    </div>

    <div id="healthSubContent"></div>
  `;

  container.querySelectorAll('[data-hsub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.subTab = btn.dataset.hsub;
      renderHealthModule(ctx);
    });
  });

  const sub = container.querySelector('#healthSubContent');

  if (state.subTab === 'overview') {
    renderDailyHealthSub(ctx, sub, profile, todayMetric, sortedMetrics, weeklySummary, latestLab);
  } else if (state.subTab === 'workouts') {
    renderWorkoutsSub(ctx, sub, profile, workoutProgramDoc?.sessions || [], workouts, weeklySummary);
  } else if (state.subTab === 'lipids') {
    renderLipidsSub(ctx, sub, sortedLabs);
  } else if (state.subTab === 'nutrition') {
    renderNutritionSub(ctx, sub, profile, todayMetric, meals);
  } else if (state.subTab === 'reminders') {
    renderRemindersSub(ctx, sub, profile);
  }
}

function renderDailyHealthSub(ctx, sub, profile, todayMetric, sortedMetrics, weeklySummary, latestLab) {
  const stepsTarget = profile?.dailyStepsTarget || 8000;
  const stepsVal = Number(todayMetric.steps) || 0;
  const stepsPct = Math.min(100, Math.round((stepsVal / stepsTarget) * 100));

  const waterTarget = profile?.waterTargetGlasses || 8;
  const waterVal = Number(todayMetric.waterGlasses) || 0;
  const waterPct = Math.min(100, Math.round((waterVal / waterTarget) * 100));

  sub.innerHTML = `
    <div class="grid-4" style="margin-bottom:13px">
      <div class="stat-card">
        <span class="stat-label">ก้าวเดินวันนี้</span>
        <strong class="stat-value">${stepsVal.toLocaleString()}</strong>
        <span class="stat-sub">เป้าหมาย ${stepsTarget.toLocaleString()}+ ก้าว</span>
        <div class="progress-track"><div class="progress-fill" style="width:${stepsPct}%"></div></div>
      </div>
      <div class="stat-card">
        <span class="stat-label">น้ำดื่มวันนี้</span>
        <strong class="stat-value">${waterVal} / ${waterTarget} แก้ว</strong>
        <span class="stat-sub">ประมาณ ${waterVal * 250} มล.</span>
        <div class="progress-track"><div class="progress-fill" style="width:${waterPct}%"></div></div>
      </div>
      <div class="stat-card">
        <span class="stat-label">แอโรบิกสัปดาห์นี้</span>
        <strong class="stat-value">${weeklySummary.aerobicMinutes} นาที</strong>
        <span class="stat-sub">เป้าหมาย ≥150 นาที/สัปดาห์</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">เวทเทรนนิ่งสัปดาห์นี้</span>
        <strong class="stat-value">${weeklySummary.strengthDays} วัน</strong>
        <span class="stat-sub">เป้าหมาย ≥2 วัน/สัปดาห์</span>
      </div>
    </div>

    <div class="card">
      <div class="row-wrap" style="margin-bottom:8px">
        <div>
          <h3>บันทึกสุขภาพประจำวัน (น้ำหนัก · รอบเอว · การนอน · ก้าวเดิน · ความดันโลหิต)</h3>
          <span class="muted">เลือกวันที่เพื่อบันทึกหรืออัปเดตข้อมูลย้อนหลังได้</span>
        </div>
        <div style="display:flex;gap:6px">
          <button class="btn secondary small" id="quickAddWaterBtn">+ ดื่มน้ำ 1 แก้ว</button>
          <button class="btn secondary small" id="quickAdd1000StepsBtn">+1,000 ก้าว</button>
        </div>
      </div>

      <div class="grid-3">
        <div class="form-group">
          <label class="form-label">วันที่บันทึก</label>
          <input type="date" class="input" id="hmDate" value="${esc(todayMetric.date)}">
        </div>
        <div class="form-group">
          <label class="form-label">น้ำหนัก (กก.)</label>
          <input type="number" step="0.1" min="25" max="250" class="input" id="hmWeight" value="${esc(todayMetric.weightKg ?? '')}" placeholder="เช่น 68.5">
        </div>
        <div class="form-group">
          <label class="form-label">รอบเอว (นิ้ว)</label>
          <input type="number" step="0.1" min="18" max="70" class="input" id="hmWaist" value="${esc(todayMetric.waistInches ?? '')}" placeholder="เช่น 33.5">
        </div>
      </div>

      <div class="grid-3">
        <div class="form-group">
          <label class="form-label">จำนวนก้าวเดิน (ก้าว)</label>
          <input type="number" min="0" max="100000" class="input" id="hmSteps" value="${esc(todayMetric.steps || '')}" placeholder="8000">
        </div>
        <div class="form-group">
          <label class="form-label">ชั่วโมงนอนเมื่อคืน (ชม.)</label>
          <input type="number" step="0.25" min="0" max="24" class="input" id="hmSleep" value="${esc(todayMetric.sleepHours ?? '')}" placeholder="7.5">
        </div>
        <div class="form-group">
          <label class="form-label">น้ำดื่ม (แก้ว · 250 มล.)</label>
          <input type="number" min="0" max="30" class="input" id="hmWater" value="${esc(todayMetric.waterGlasses ?? 0)}">
        </div>
      </div>

      <div class="grid-3">
        <div class="form-group">
          <label class="form-label">ความดันตัวบน Systolic (mmHg)</label>
          <input type="number" min="60" max="260" class="input" id="hmSys" value="${esc(todayMetric.systolic ?? '')}" placeholder="120">
        </div>
        <div class="form-group">
          <label class="form-label">ความดันตัวล่าง Diastolic (mmHg)</label>
          <input type="number" min="40" max="160" class="input" id="hmDia" value="${esc(todayMetric.diastolic ?? '')}" placeholder="80">
        </div>
        <div class="form-group">
          <label class="form-label">ชีพจร Pulse (ครั้ง/นาที)</label>
          <input type="number" min="30" max="220" class="input" id="hmPulse" value="${esc(todayMetric.pulse ?? '')}" placeholder="70">
        </div>
      </div>

      <div class="actions-row">
        <button class="btn" id="saveDailyHealthBtn">บันทึกข้อมูลสุขภาพ</button>
      </div>
    </div>

    ${latestLab ? `
      <div class="card card-cream">
        <div class="row-wrap">
          <div>
            <span class="eyebrow">${latestLab.isHistoricalBaseline ? 'ข้อมูลผลเลือดตั้งต้นจากประวัติเดิม' : 'ผลตรวจไขมันในเลือดล่าสุดที่บันทึก'} (${esc(latestLab.testDate)})</span>
            <h3 style="margin-top:3px">TC ${esc(latestLab.totalCholesterol ?? '-')} · LDL ${esc(latestLab.ldl ?? '-')} · HDL ${esc(latestLab.hdl ?? '-')} · TG ${esc(latestLab.triglycerides ?? '-')} mg/dL</h3>
          </div>
          <button class="btn outline small" id="jumpLipidsBtn">ดูกราฟแนวโน้ม & แก้ไข</button>
        </div>
      </div>
    ` : ''}

    <div class="card">
      <h3>ประวัติบันทึกสุขภาพล่าสุด (${sortedMetrics.length} วัน)</h3>
      ${sortedMetrics.length === 0 ? `<div class="empty-state">ยังไม่มีประวัติบันทึกสุขภาพประจำวัน</div>` : sortedMetrics.slice(0, 14).map((m) => `
        <div class="list-item">
          <div class="list-item-body">
            <div class="list-item-title">${esc(m.date)}</div>
            <div class="list-item-meta">
              น้ำหนัก ${m.weightKg ?? '-'} กก. · เอว ${m.waistInches ?? '-'} นิ้ว · ${Number(m.steps || 0).toLocaleString()} ก้าว · นอน ${m.sleepHours ?? '-'} ชม. · น้ำ ${m.waterGlasses ?? 0} แก้ว
              ${m.systolic && m.diastolic ? ` · BP ${m.systolic}/${m.diastolic} mmHg` : ''}
            </div>
          </div>
          <button class="btn danger small" data-del-hm="${esc(m.id)}">ลบ</button>
        </div>
      `).join('')}
    </div>
  `;

  sub.querySelector('#jumpLipidsBtn')?.addEventListener('click', () => {
    state.subTab = 'lipids';
    renderHealthModule(ctx);
  });

  sub.querySelector('#quickAddWaterBtn')?.addEventListener('click', async () => {
    const rec = { ...todayMetric, id: todayMetric.id || `hlth_${toISODate()}`, waterGlasses: (Number(todayMetric.waterGlasses) || 0) + 1, updatedAt: new Date().toISOString() };
    await ctx.db.put('health_metrics', rec);
    ctx.toast('บันทึกดื่มน้ำ +1 แก้วแล้ว');
    renderHealthModule(ctx);
  });

  sub.querySelector('#quickAdd1000StepsBtn')?.addEventListener('click', async () => {
    const rec = { ...todayMetric, id: todayMetric.id || `hlth_${toISODate()}`, steps: (Number(todayMetric.steps) || 0) + 1000, updatedAt: new Date().toISOString() };
    await ctx.db.put('health_metrics', rec);
    ctx.toast('เพิ่ม +1,000 ก้าวแล้ว');
    renderHealthModule(ctx);
  });

  sub.querySelector('#saveDailyHealthBtn')?.addEventListener('click', async () => {
    const date = sub.querySelector('#hmDate').value || toISODate();
    const existingForDate = sortedMetrics.find((m) => m.date === date);
    const rec = {
      id: existingForDate?.id || `hlth_${date}`,
      date,
      weightKg: clampNumber(sub.querySelector('#hmWeight').value, 20, 300, null),
      waistInches: clampNumber(sub.querySelector('#hmWaist').value, 15, 80, null),
      steps: clampNumber(sub.querySelector('#hmSteps').value, 0, 200000, 0),
      sleepHours: clampNumber(sub.querySelector('#hmSleep').value, 0, 24, null),
      waterGlasses: clampNumber(sub.querySelector('#hmWater').value, 0, 40, 0),
      systolic: clampNumber(sub.querySelector('#hmSys').value, 50, 280, null),
      diastolic: clampNumber(sub.querySelector('#hmDia').value, 30, 180, null),
      pulse: clampNumber(sub.querySelector('#hmPulse').value, 25, 240, null),
      updatedAt: new Date().toISOString()
    };
    await ctx.db.put('health_metrics', rec);
    ctx.toast(`บันทึกสุขภาพวันที่ ${date} เรียบร้อย`);
    renderHealthModule(ctx);
  });

  sub.querySelectorAll('[data-del-hm]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await ctx.db.delete('health_metrics', btn.dataset.delHm);
      ctx.toast('ลบรายการบันทึกสุขภาพแล้ว');
      renderHealthModule(ctx);
    });
  });
}

function renderWorkoutsSub(ctx, sub, profile, programSessions, workouts, weeklySummary) {
  const aerobicTarget = profile?.weeklyAerobicMinutesTarget || 150;
  const strengthTarget = profile?.weeklyStrengthDaysTarget || 2;
  const aerobicPct = Math.min(100, Math.round((weeklySummary.aerobicMinutes / aerobicTarget) * 100));
  const strengthPct = Math.min(100, Math.round((weeklySummary.strengthDays / strengthTarget) * 100));
  const sortedWorkouts = workouts.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));

  sub.innerHTML = `
    <div class="grid-2" style="margin-bottom:13px">
      <div class="card card-mint" style="margin:0">
        <span class="eyebrow">AEROBIC WEEKLY TARGET</span>
        <h3 style="font-size:20px;margin:4px 0">${weeklySummary.aerobicMinutes} / ${aerobicTarget} นาที</h3>
        <div class="muted">กิจกรรมแอโรบิกระดับปานกลางต่อสัปดาห์</div>
        <div class="progress-track"><div class="progress-fill" style="width:${aerobicPct}%"></div></div>
      </div>
      <div class="card card-mint" style="margin:0">
        <span class="eyebrow">STRENGTH TRAINING TARGET</span>
        <h3 style="font-size:20px;margin:4px 0">${weeklySummary.strengthDays} / ${strengthTarget} วัน</h3>
        <div class="muted">ฝึกความแข็งแรงกล้ามเนื้ออย่างน้อย 2 วัน/สัปดาห์</div>
        <div class="progress-track"><div class="progress-fill" style="width:${strengthPct}%"></div></div>
      </div>
    </div>

    <div class="card">
      <h3>ตารางโปรแกรมออกกำลังกายหลัก (${esc(profile?.exerciseLocation || 'ฟิตเนสคอนโด')} · ช่วงเย็น)</h3>
      <p class="muted" style="margin-top:0">กดปุ่ม "บันทึกว่าทำวันนี้" เพื่อบันทึกเข้าประวัติและคำนวณนาทีสัปดาห์นี้ทันที</p>
      ${programSessions.map((s) => `
        <div class="list-item">
          <div class="list-item-body">
            <div class="list-item-title">${esc(s.dayName)} · ${esc(s.title)}</div>
            <div class="list-item-meta">${esc(s.exercises)} (${s.targetMinutes} นาที · ${s.type === 'strength' ? 'Strength' : 'Aerobic'})</div>
          </div>
          <button class="btn secondary small" data-quick-workout="${esc(s.id)}">✓ บันทึกว่าทำวันนี้</button>
        </div>
      `).join('')}
    </div>

    <div class="card">
      <h3>บันทึกการออกกำลังกายเพิ่มเติม (Custom Workout Log)</h3>
      <div class="grid-3">
        <div class="form-group">
          <label class="form-label">วันที่</label>
          <input type="date" class="input" id="wkDate" value="${esc(toISODate())}">
        </div>
        <div class="form-group">
          <label class="form-label">ประเภท</label>
          <select class="input" id="wkType">
            <option value="aerobic">คาร์ดิโอ / แอโรบิก (Cardio)</option>
            <option value="strength">เวทเทรนนิ่ง (Strength)</option>
            <option value="mixed">ผสมผสาน (Strength + Cardio)</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">ระยะเวลา (นาที)</label>
          <input type="number" min="5" max="360" class="input" id="wkMins" value="45">
        </div>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">ชื่อกิจกรรม</label>
          <input class="input" id="wkTitle" placeholder="เช่น เดินชันลู่วิ่ง, Strength A, ว่ายน้ำคอนโด">
        </div>
        <div class="form-group">
          <label class="form-label">ความหนัก / หมายเหตุ</label>
          <input class="input" id="wkNotes" placeholder="เช่น Zone 2 HR 125-135 bpm">
        </div>
      </div>
      <div class="actions-row">
        <button class="btn" id="saveWorkoutBtn">+ บันทึกประวัติออกกำลังกาย</button>
      </div>
    </div>

    <div class="card">
      <h3>ประวัติการออกกำลังกาย (${sortedWorkouts.length} ครั้ง)</h3>
      ${sortedWorkouts.length === 0 ? `<div class="empty-state">ยังไม่มีบันทึกการออกกำลังกายในสัปดาห์นี้</div>` : sortedWorkouts.slice(0, 20).map((w) => `
        <div class="list-item">
          <div class="list-item-body">
            <div class="list-item-title">${esc(w.date)} · ${esc(w.title)}</div>
            <div class="list-item-meta">${w.durationMinutes} นาที · ประเภท: ${esc(w.type)} ${w.notes ? '· ' + esc(w.notes) : ''}</div>
          </div>
          <button class="btn danger small" data-del-wk="${esc(w.id)}">ลบ</button>
        </div>
      `).join('')}
    </div>
  `;

  sub.querySelectorAll('[data-quick-workout]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const tpl = programSessions.find((s) => s.id === btn.dataset.quickWorkout);
      if (!tpl) return;
      await ctx.db.put('workouts', {
        id: uid('wk'),
        date: toISODate(),
        title: tpl.title,
        type: tpl.type,
        durationMinutes: Number(tpl.targetMinutes) || 45,
        location: tpl.location,
        notes: tpl.exercises,
        completed: true,
        createdAt: new Date().toISOString()
      });
      ctx.toast(`บันทึก "${tpl.title}" เรียบร้อย!`);
      renderHealthModule(ctx);
    });
  });

  sub.querySelector('#saveWorkoutBtn')?.addEventListener('click', async () => {
    const title = sanitizeText(sub.querySelector('#wkTitle').value, 180) || 'ออกกำลังกาย';
    const durationMinutes = clampNumber(sub.querySelector('#wkMins').value, 1, 600, 45);
    await ctx.db.put('workouts', {
      id: uid('wk'),
      date: sub.querySelector('#wkDate').value || toISODate(),
      title,
      type: sub.querySelector('#wkType').value,
      durationMinutes,
      notes: sanitizeText(sub.querySelector('#wkNotes').value, 250),
      completed: true,
      createdAt: new Date().toISOString()
    });
    ctx.toast('บันทึกการออกกำลังกายแล้ว');
    renderHealthModule(ctx);
  });

  sub.querySelectorAll('[data-del-wk]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await ctx.db.delete('workouts', btn.dataset.delWk);
      ctx.toast('ลบประวัติการออกกำลังกายแล้ว');
      renderHealthModule(ctx);
    });
  });
}

function renderLipidSvgChart(chronologicalLabs) {
  if (!chronologicalLabs.length) return '';
  const width = 580;
  const height = 210;
  const padL = 44;
  const padR = 24;
  const padT = 20;
  const padB = 34;

  const allVals = [];
  chronologicalLabs.forEach((l) => {
    [l.totalCholesterol, l.ldl, l.hdl, l.triglycerides].forEach((v) => {
      if (Number(v) > 0) allVals.push(Number(v));
    });
  });
  const maxVal = Math.max(300, ...allVals) + 20;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const xFor = (i) => chronologicalLabs.length === 1
    ? padL + plotW / 2
    : padL + (i / (chronologicalLabs.length - 1)) * plotW;
  const yFor = (val) => padT + plotH - ((Number(val) || 0) / maxVal) * plotH;

  const series = [
    { key: 'totalCholesterol', label: 'TC', color: '#1b4d3e' },
    { key: 'ldl', label: 'LDL', color: '#a63d33' },
    { key: 'hdl', label: 'HDL', color: '#255c7d' },
    { key: 'triglycerides', label: 'TG', color: '#9e7638' }
  ];

  const linesSvg = series.map((s) => {
    const pts = chronologicalLabs
      .map((row, idx) => (Number(row[s.key]) > 0 ? { x: xFor(idx), y: yFor(row[s.key]), val: row[s.key] } : null))
      .filter(Boolean);
    if (!pts.length) return '';
    const poly = pts.length > 1
      ? `<polyline fill="none" stroke="${s.color}" stroke-width="2.4" points="${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" />`
      : '';
    const circles = pts.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="${s.color}" /><text x="${p.x.toFixed(1)}" y="${(p.y - 8).toFixed(1)}" text-anchor="middle" font-size="10" fill="${s.color}" font-weight="600">${p.val}</text>`).join('');
    return poly + circles;
  }).join('');

  const xLabels = chronologicalLabs.map((row, idx) => (
    `<text x="${xFor(idx).toFixed(1)}" y="${height - 10}" text-anchor="middle" font-size="10" fill="#6e7a73">${esc(row.testDate)}</text>`
  )).join('');

  return `
    <div class="chart-box">
      <svg viewBox="0 0 ${width} ${height}" style="width:100%;min-width:340px;height:auto;background:#fbfaf7;border-radius:12px;border:1px solid var(--line)">
        <line x1="${padL}" y1="${yFor(200).toFixed(1)}" x2="${width - padR}" y2="${yFor(200).toFixed(1)}" stroke="#e4e7e2" stroke-dasharray="4 4" />
        <text x="8" y="${(yFor(200) + 3).toFixed(1)}" font-size="9.5" fill="#6e7a73">200</text>
        <line x1="${padL}" y1="${yFor(130).toFixed(1)}" x2="${width - padR}" y2="${yFor(130).toFixed(1)}" stroke="#e4e7e2" stroke-dasharray="4 4" />
        <text x="8" y="${(yFor(130) + 3).toFixed(1)}" font-size="9.5" fill="#6e7a73">130</text>
        ${linesSvg}
        ${xLabels}
      </svg>
      <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:6px;font-size:11.5px">
        <span><b style="color:#1b4d3e">●</b> Total Cholesterol (TC)</span>
        <span><b style="color:#a63d33">●</b> LDL</span>
        <span><b style="color:#255c7d">●</b> HDL</span>
        <span><b style="color:#9e7638">●</b> Triglycerides (TG)</span>
      </div>
    </div>
  `;
}

function renderLipidsSub(ctx, sub, sortedLabs) {
  const latest = sortedLabs[0];
  const chronological = sortedLabs.slice().reverse();
  const nonHdl = latest && latest.totalCholesterol && latest.hdl
    ? latest.totalCholesterol - latest.hdl
    : null;

  sub.innerHTML = `
    ${latest ? `
      <div class="card">
        <div class="row-wrap" style="margin-bottom:8px">
          <div>
            <span class="eyebrow">CHOLESTEROL & LIPID DASHBOARD</span>
            <h3 style="margin-top:2px">ข้อมูลล่าสุดที่บันทึก (${esc(latest.testDate)})</h3>
          </div>
          ${latest.isHistoricalBaseline ? `<span class="pill gold">ข้อมูลประวัติเดิมที่ผู้ใช้ระบุไว้ตั้งต้น</span>` : `<span class="pill">ผลตรวจที่บันทึกโดยผู้ใช้</span>`}
        </div>
        ${latest.isHistoricalBaseline ? `<div class="notice">ค่าชุดนี้ (TC 272 · LDL 176 · HDL 95 · TG 103 mg/dL) เป็นค่าประวัติเดิมที่คุณให้ไว้ตอนตั้งค่า ไม่ใช่ผลตรวจอัตโนมัติปัจจุบัน คุณสามารถกด "แก้ไข" เพื่อระบุวันที่ตรวจจริง หรือบันทึกผลตรวจเลือดครั้งใหม่ด้านล่างเพื่อเปรียบเทียบแนวโน้ม</div>` : ''}
        <div class="grid-4">
          <div class="stat-card">
            <span class="stat-label">Total Cholesterol</span>
            <strong class="stat-value">${esc(latest.totalCholesterol ?? '-')}</strong>
            <span class="stat-sub">mg/dL</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">LDL Cholesterol</span>
            <strong class="stat-value">${esc(latest.ldl ?? '-')}</strong>
            <span class="stat-sub">mg/dL</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">HDL Cholesterol</span>
            <strong class="stat-value">${esc(latest.hdl ?? '-')}</strong>
            <span class="stat-sub">mg/dL</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">Triglycerides</span>
            <strong class="stat-value">${esc(latest.triglycerides ?? '-')}</strong>
            <span class="stat-sub">mg/dL ${nonHdl !== null ? `· Non-HDL ${nonHdl}` : ''}</span>
          </div>
        </div>
        <div style="margin-top:12px">
          ${renderLipidSvgChart(chronological)}
        </div>
      </div>
    ` : ''}

    <div class="card">
      <h3 id="labFormHeading">บันทึก / อัปเดตผลตรวจเลือด (Blood Test History)</h3>
      <input type="hidden" id="labEditId" value="">
      <div class="grid-3">
        <div class="form-group">
          <label class="form-label">วันที่ตรวจเลือด *</label>
          <input type="date" class="input" id="labDateInput" value="${esc(toISODate())}">
        </div>
        <div class="form-group">
          <label class="form-label">Total Cholesterol (mg/dL)</label>
          <input type="number" min="40" max="800" class="input" id="labTcInput" placeholder="เช่น 210">
        </div>
        <div class="form-group">
          <label class="form-label">LDL (mg/dL)</label>
          <input type="number" min="10" max="600" class="input" id="labLdlInput" placeholder="เช่น 130">
        </div>
      </div>
      <div class="grid-3">
        <div class="form-group">
          <label class="form-label">HDL (mg/dL)</label>
          <input type="number" min="10" max="250" class="input" id="labHdlInput" placeholder="เช่น 65">
        </div>
        <div class="form-group">
          <label class="form-label">Triglycerides (mg/dL)</label>
          <input type="number" min="15" max="1500" class="input" id="labTgInput" placeholder="เช่น 100">
        </div>
        <div class="form-group">
          <label class="form-label">โรงพยาบาล / หมายเหตุ</label>
          <input class="input" id="labNotesInput" placeholder="เช่น ตรวจสุขภาพประจำปี งดอาหาร 12 ชม.">
        </div>
      </div>
      <div class="actions-row">
        <button class="btn" id="saveLabRecordBtn">บันทึกผลตรวจเลือด</button>
      </div>
    </div>

    <div class="card">
      <h3>ประวัติผลตรวจทั้งหมด (${sortedLabs.length} รายการ)</h3>
      ${sortedLabs.map((l) => `
        <div class="list-item">
          <div class="list-item-body">
            <div class="list-item-title">${esc(l.testDate)} ${l.isHistoricalBaseline ? '<span class="pill gold">ค่าประวัติตั้งต้น</span>' : ''}</div>
            <div class="list-item-meta">TC ${l.totalCholesterol ?? '-'} · LDL ${l.ldl ?? '-'} · HDL ${l.hdl ?? '-'} · TG ${l.triglycerides ?? '-'} mg/dL</div>
            ${l.notes ? `<div class="smallprint">${esc(l.notes)}</div>` : ''}
          </div>
          <div style="display:flex;gap:6px">
            <button class="btn outline small" data-edit-lab="${esc(l.id)}">แก้ไข</button>
            <button class="btn danger small" data-del-lab="${esc(l.id)}">ลบ</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  sub.querySelector('#saveLabRecordBtn')?.addEventListener('click', async () => {
    const editId = sub.querySelector('#labEditId').value;
    const testDate = sub.querySelector('#labDateInput').value || toISODate();
    const totalCholesterol = clampNumber(sub.querySelector('#labTcInput').value, 20, 1000, null);
    const ldl = clampNumber(sub.querySelector('#labLdlInput').value, 5, 800, null);
    const hdl = clampNumber(sub.querySelector('#labHdlInput').value, 5, 300, null);
    const triglycerides = clampNumber(sub.querySelector('#labTgInput').value, 10, 2000, null);

    if (!totalCholesterol && !ldl && !hdl && !triglycerides) {
      ctx.toast('กรุณากรอกค่าผลเลือดอย่างน้อย 1 รายการ');
      return;
    }

    await ctx.db.put('blood_tests', {
      id: editId || uid('lab'),
      testDate,
      isHistoricalBaseline: false,
      totalCholesterol,
      ldl,
      hdl,
      triglycerides,
      notes: sanitizeText(sub.querySelector('#labNotesInput').value, 300),
      updatedAt: new Date().toISOString()
    });
    ctx.toast('บันทึกผลตรวจเลือดเรียบร้อย');
    renderHealthModule(ctx);
  });

  sub.querySelectorAll('[data-edit-lab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = sortedLabs.find((x) => x.id === btn.dataset.editLab);
      if (!target) return;
      sub.querySelector('#labFormHeading').textContent = `แก้ไขผลตรวจเลือด (${target.testDate})`;
      sub.querySelector('#labEditId').value = target.id;
      sub.querySelector('#labDateInput').value = target.testDate || toISODate();
      sub.querySelector('#labTcInput').value = target.totalCholesterol ?? '';
      sub.querySelector('#labLdlInput').value = target.ldl ?? '';
      sub.querySelector('#labHdlInput').value = target.hdl ?? '';
      sub.querySelector('#labTgInput').value = target.triglycerides ?? '';
      sub.querySelector('#labNotesInput').value = target.notes || '';
      sub.querySelector('#labFormHeading').scrollIntoView({ behavior: 'smooth' });
    });
  });

  sub.querySelectorAll('[data-del-lab]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await ctx.db.delete('blood_tests', btn.dataset.delLab);
      ctx.toast('ลบรายการผลตรวจเลือดแล้ว');
      renderHealthModule(ctx);
    });
  });
}

function renderNutritionSub(ctx, sub, profile, todayMetric, meals) {
  const sortedMeals = meals.slice().sort((a, b) => String(b.date + (b.createdAt || '')).localeCompare(String(a.date + (a.createdAt || ''))));
  const waterTarget = profile?.waterTargetGlasses || 8;
  const waterVal = Number(todayMetric.waterGlasses) || 0;

  sub.innerHTML = `
    <div class="card card-mint">
      <div class="row-wrap">
        <div>
          <span class="eyebrow">HYDRATION TRACKER</span>
          <h3 style="margin:3px 0">น้ำดื่มวันนี้: ${waterVal} / ${waterTarget} แก้ว (${waterVal * 250} มล.)</h3>
        </div>
        <div style="display:flex;gap:6px">
          <button class="btn outline small" id="waterMinusBtn">-1 แก้ว</button>
          <button class="btn small" id="waterPlusBtn">+1 แก้ว (250 มล.)</button>
        </div>
      </div>
    </div>

    <div class="card">
      <h3>บันทึกมื้ออาหารและโภชนาการ (Nutrition & Meal Logging)</h3>
      <div class="grid-3">
        <div class="form-group">
          <label class="form-label">วันที่</label>
          <input type="date" class="input" id="mealDate" value="${esc(toISODate())}">
        </div>
        <div class="form-group">
          <label class="form-label">มื้ออาหาร</label>
          <select class="input" id="mealSlot">
            <option value="อาหารเช้า">อาหารเช้า (Breakfast)</option>
            <option value="อาหารกลางวัน">อาหารกลางวัน (Lunch)</option>
            <option value="อาหารเย็น">อาหารเย็น (Dinner)</option>
            <option value="ของว่าง / เครื่องดื่ม">ของว่าง / กาแฟ</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">ลักษณะโภชนาการ</label>
          <select class="input" id="mealTag">
            ${MEAL_TAGS.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">รายการอาหารที่รับประทาน *</label>
        <input class="input" id="mealDesc" placeholder="เช่น ข้าวกล้องปลาแซลมอนย่าง ผักลวก กาแฟดำไม่ใส่น้ำตาล">
      </div>
      <div class="actions-row">
        <button class="btn" id="saveMealBtn">+ บันทึกมื้ออาหาร</button>
      </div>
    </div>

    <div class="card">
      <h3>ประวัติมื้ออาหารล่าสุด (${sortedMeals.length} มื้อ)</h3>
      ${sortedMeals.length === 0 ? `<div class="empty-state">ยังไม่มีบันทึกมื้ออาหาร</div>` : sortedMeals.slice(0, 20).map((m) => `
        <div class="list-item">
          <div class="list-item-body">
            <div class="list-item-title">${esc(m.date)} · ${esc(m.slot)} — ${esc(m.description)}</div>
            <div class="list-item-meta">${esc(m.tag || '')}</div>
          </div>
          <button class="btn danger small" data-del-meal="${esc(m.id)}">ลบ</button>
        </div>
      `).join('')}
    </div>
  `;

  const adjustWater = async (delta) => {
    const next = Math.max(0, waterVal + delta);
    await ctx.db.put('health_metrics', {
      ...todayMetric,
      id: todayMetric.id || `hlth_${toISODate()}`,
      date: toISODate(),
      waterGlasses: next,
      updatedAt: new Date().toISOString()
    });
    renderHealthModule(ctx);
  };

  sub.querySelector('#waterPlusBtn')?.addEventListener('click', () => adjustWater(1));
  sub.querySelector('#waterMinusBtn')?.addEventListener('click', () => adjustWater(-1));

  sub.querySelector('#saveMealBtn')?.addEventListener('click', async () => {
    const description = sanitizeText(sub.querySelector('#mealDesc').value, 240);
    if (!description) {
      ctx.toast('กรุณาระบุรายการอาหาร');
      return;
    }
    await ctx.db.put('meals', {
      id: uid('meal'),
      date: sub.querySelector('#mealDate').value || toISODate(),
      slot: sub.querySelector('#mealSlot').value,
      tag: sub.querySelector('#mealTag').value,
      description,
      createdAt: new Date().toISOString()
    });
    ctx.toast('บันทึกมื้ออาหารแล้ว');
    renderHealthModule(ctx);
  });

  sub.querySelectorAll('[data-del-meal]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await ctx.db.delete('meals', btn.dataset.delMeal);
      ctx.toast('ลบรายการมื้ออาหารแล้ว');
      renderHealthModule(ctx);
    });
  });
}

function renderRemindersSub(ctx, sub, profile) {
  const perm = ctx.notifications.getPermissionState();
  const activeTimer = ctx.notifications.isSedentaryTimerRunning();

  sub.innerHTML = `
    <div class="card">
      <h3>ตั้งค่าแจ้งเตือนลดพฤติกรรมเนือยนิ่ง & ออกกำลังกาย</h3>
      <p class="muted" style="margin-top:0">แจ้งเตือนให้ลุกเดินยืดเส้นทุก 50–60 นาทีระหว่างเวลาทำงานที่อโศก และเตือนออกกำลังกายช่วงเย็นที่ฟิตเนสคอนโด</p>

      <div class="notice info">
        สถานะสิทธิ์การแจ้งเตือนของอุปกรณ์: <strong>${esc(perm)}</strong> · ตัวจับเวลาเตือนลุกเดิน: <strong>${activeTimer ? 'กำลังทำงาน' : 'ปิดอยู่'}</strong>
      </div>

      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">รอบเตือนลุกเดินพักสายตา (นาที · แนะนำ 50–60 นาที)</label>
          <input type="number" min="15" max="180" class="input" id="remIntervalInput" value="${esc(profile?.sedentaryBreakMinutes || 55)}">
        </div>
        <div class="form-group">
          <label class="form-label">เวลาเตือนออกกำลังกายช่วงเย็น</label>
          <input type="time" class="input" id="remExerciseTime" value="${esc(profile?.exerciseReminderTime || '19:30')}">
        </div>
      </div>

      <div class="actions-row" style="margin-top:12px">
        <button class="btn secondary" id="reqNotifPermBtn">1. ขออนุญาตแจ้งเตือน (Notification Permission)</button>
        <button class="btn" id="startSedentaryBtn">2. เริ่มตั้งเตือนลุกเดินอัตโนมัติ</button>
        <button class="btn outline" id="stopSedentaryBtn">หยุดตัวเตือน</button>
        <button class="btn outline" id="testNotifBtn">ทดสอบส่งแจ้งเตือนทันที</button>
      </div>
    </div>
  `;

  sub.querySelector('#reqNotifPermBtn')?.addEventListener('click', async () => {
    const res = await ctx.notifications.requestPermission();
    ctx.toast(res === 'granted' ? 'ได้รับสิทธิ์การแจ้งเตือนแล้ว' : `สถานะสิทธิ์: ${res}`);
    renderHealthModule(ctx);
  });

  sub.querySelector('#startSedentaryBtn')?.addEventListener('click', async () => {
    const mins = clampNumber(sub.querySelector('#remIntervalInput').value, 15, 180, 55);
    const exTime = sub.querySelector('#remExerciseTime').value || '19:30';
    const updatedProfile = {
      ...profile,
      id: 'owner_profile',
      sedentaryBreakMinutes: mins,
      exerciseReminderTime: exTime,
      sedentaryReminderEnabled: true
    };
    await ctx.db.put('meta', updatedProfile);
    await ctx.notifications.startSedentaryReminder(mins, exTime);
    ctx.toast(`เปิดเตือนลุกเดินทุก ${mins} นาที และเตือนฟิตเนสเวลา ${exTime} แล้ว`);
    renderHealthModule(ctx);
  });

  sub.querySelector('#stopSedentaryBtn')?.addEventListener('click', async () => {
    ctx.notifications.stopSedentaryReminder();
    await ctx.db.put('meta', { ...profile, id: 'owner_profile', sedentaryReminderEnabled: false });
    ctx.toast('ปิดตัวเตือนลุกเดินแล้ว');
    renderHealthModule(ctx);
  });

  sub.querySelector('#testNotifBtn')?.addEventListener('click', async () => {
    await ctx.notifications.sendImmediateNotification(
      'MyLife 360 · ได้เวลาลุกเดินเปลี่ยนอิริยาบถ',
      'พักสายตาจากหน้าจอ เดินยืดเส้น 3–5 นาที เพื่อสุขภาพหัวใจและหลอดเลือด'
    );
    ctx.toast('ส่งการแจ้งเตือนทดสอบแล้ว');
  });
}
