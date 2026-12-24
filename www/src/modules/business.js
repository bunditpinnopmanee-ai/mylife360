/**
 * MyLife 360 — Module C: Business Management (ATL Recovery CEO Dashboard)
 *
 * Covers all 11 required capabilities:
 * 1. CEO Dashboard  2. Business Goals  3. Monthly Targets  4. Weekly Execution Plan
 * 5. Task Assignment  6. Employee Performance Tracking  7. Sales KPI
 * 8. Lead Tracking  9. Follow-up Tracking  10. Revenue & Profit Dashboard
 * 11. Business Improvement Checklist
 *
 * Strict integrity rule:
 * Never fabricates actual business performance data. Clearly separates historical reference
 * and target KPIs from real recorded entries.
 */

import {
  uid,
  esc,
  sanitizeText,
  clampNumber,
  toISODate,
  startOfWeekMonday,
  calculateBusinessKpis
} from '../utils.js';

const state = {
  subTab: 'ceo' // 'ceo' | 'leads' | 'tasks' | 'revenue' | 'roadmap'
};

const LEAD_STAGES = [
  { value: 'inquiry', label: '1. สอบถามเบื้องต้น (New Inquiry)' },
  { value: 'diagnosing', label: '2. ส่งตรวจเช็กสื่อ (Diagnosing)' },
  { value: 'quoted', label: '3. แจ้งใบเสนอราคาแล้ว (Quoted)' },
  { value: 'in_recovery', label: '4. ลูกค้าอนุมัติ / กำลังกู้ข้อมูล' },
  { value: 'completed', label: '5. กู้ข้อมูลสำเร็จ & ส่งมอบ' },
  { value: 'lost', label: 'ยกเลิก / ไม่ซ่อม' }
];

const CHANNELS = ['Google Ads', 'เว็บไซต์ Organic (SEO)', 'LINE Official / โทรศัพท์', 'Walk-in (Exchange Tower อโศก)', 'ลูกค้าองค์กร / บอกต่อ'];

export async function renderBusinessModule(ctx) {
  const { db, container } = ctx;

  const [bizConfig, goals, checklist, tasks, leads, financials, reviews] = await Promise.all([
    db.get('meta', 'business_config'),
    db.getAll('business_goals'),
    db.getAll('business_checklist'),
    db.getAll('business_tasks'),
    db.getAll('business_leads'),
    db.getAll('business_financials'),
    db.getAll('business_reviews')
  ]);

  const kpi = calculateBusinessKpis({ leads, tasks, financials, reviews });

  container.innerHTML = `
    <div class="row-wrap" style="margin-bottom:6px">
      <div>
        <div class="eyebrow">MODULE C · CEO DASHBOARD & SYSTEMIZATION</div>
        <h2 style="margin:2px 0 0">${esc(bizConfig?.companyName || 'ATL Recovery')} · บริหารธุรกิจกู้ข้อมูล</h2>
        <div class="muted">${esc(bizConfig?.location || 'Exchange Tower, Asoke')} · <a href="${esc(bizConfig?.website || 'https://www.atlrecovery.net/')}" target="_blank" rel="noopener">atlrecovery.net ↗</a></div>
      </div>
      <span class="pill">เป้าหมาย 6 เดือน: ลดภาระ CEO</span>
    </div>

    <div class="subnav">
      <button class="subnav-btn ${state.subTab === 'ceo' ? 'active' : ''}" data-bsub="ceo">1. CEO Dashboard & แผนสัปดาห์</button>
      <button class="subnav-btn ${state.subTab === 'leads' ? 'active' : ''}" data-bsub="leads">2. Lead, Sales KPI & ติดตามใบเสนอราคา (${leads.length})</button>
      <button class="subnav-btn ${state.subTab === 'tasks' ? 'active' : ''}" data-bsub="tasks">3. มอบหมายงาน & ผลงานทีม (${tasks.filter((t) => t.status !== 'done').length})</button>
      <button class="subnav-btn ${state.subTab === 'revenue' ? 'active' : ''}" data-bsub="revenue">4. เป้ารายเดือน, รายได้ & กำไร</button>
      <button class="subnav-btn ${state.subTab === 'roadmap' ? 'active' : ''}" data-bsub="roadmap">5. เป้าหมาย 6 เดือน & SOP Checklist</button>
    </div>

    <div id="bizSubContent"></div>
  `;

  container.querySelectorAll('[data-bsub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.subTab = btn.dataset.bsub;
      renderBusinessModule(ctx);
    });
  });

  const sub = container.querySelector('#bizSubContent');

  if (state.subTab === 'ceo') {
    renderCeoDashboardSub(ctx, sub, bizConfig, kpi, reviews);
  } else if (state.subTab === 'leads') {
    renderLeadsAndSalesSub(ctx, sub, bizConfig, leads, kpi);
  } else if (state.subTab === 'tasks') {
    renderTasksAndTeamSub(ctx, sub, bizConfig, tasks, leads);
  } else if (state.subTab === 'revenue') {
    renderRevenueSub(ctx, sub, bizConfig, financials, kpi);
  } else if (state.subTab === 'roadmap') {
    renderRoadmapAndChecklistSub(ctx, sub, goals, checklist);
  }
}

function renderCeoDashboardSub(ctx, sub, bizConfig, kpi, reviews) {
  const hist = bizConfig?.historicalReference || {};
  const targets = bizConfig?.kpiTargets || {};
  const weekMonday = startOfWeekMonday(toISODate());
  const sortedReviews = reviews.slice().sort((a, b) => String(b.weekStart).localeCompare(String(a.weekStart)));

  sub.innerHTML = `
    <div class="card card-mint">
      <div class="eyebrow">SIX-MONTH STRATEGIC OBJECTIVE</div>
      <h3 style="font-size:18px;margin:4px 0">${esc(bizConfig?.sixMonthObjective || '')}</h3>
      <div class="muted">ทีมปัจจุบัน: Admin 2 คน · Technician 1 คน · Manager 1 คน · บริการกู้ข้อมูลครบ 10 ประเภท</div>
    </div>

    <div class="notice">
      <strong>การแยกข้อมูลเป้าหมาย vs ผลงานจริง:</strong> ข้อมูลอ้างอิงในอดีต (~${hist.approxCasesPerMonth || 150} เคส/เดือน · เฉลี่ย ~${(hist.approxAvgRevenuePerCaseThb || 5000).toLocaleString()} บาท/เคส · งบ Google Ads ~${(hist.approxGoogleAdsBudgetThb || 35000).toLocaleString()} บาท/เดือน) แสดงไว้เป็นเกณฑ์อ้างอิงเท่านั้น ตัวเลขผลงานจริงด้านล่างคำนวณจากรายการที่คุณบันทึกจริงในแอป (ไม่สร้างตัวเลขจำลอง)
    </div>

    <div class="section-header">
      <h2>ดัชนีชี้วัดหลักของ CEO (Target KPIs vs ผลบันทึกจริง)</h2>
    </div>

    <div class="grid-3">
      <div class="stat-card">
        <span class="stat-label">Admin ดูแลลูกค้าเบื้องต้นเอง</span>
        <strong class="stat-value">${kpi.adminPct !== null ? `${kpi.adminPct}%` : 'รอบันทึกเคส'}</strong>
        <span class="stat-sub">เป้าหมาย: ≥${targets.adminInquiryMinPct || 70}% ของเคสสอบถาม</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">CEO ต้องตอบลูกค้าด้วยตัวเอง</span>
        <strong class="stat-value" style="color:${kpi.ceoPct !== null && kpi.ceoPct > 30 ? 'var(--red)' : 'var(--green-deep)'}">${kpi.ceoPct !== null ? `${kpi.ceoPct}%` : 'รอบันทึกเคส'}</strong>
        <span class="stat-sub">เป้าเริ่มต้น ≤${targets.ceoInquiryInitialMaxPct || 30}% → เป้าถัดไป ≤${targets.ceoInquiryTargetMaxPct || 25}%</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">ติดตามใบเสนอราคาครบถ้วน</span>
        <strong class="stat-value">${kpi.quoteFollowUpPct !== null ? `${kpi.quoteFollowUpPct}%` : 'รอใบเสนอราคา'}</strong>
        <span class="stat-sub">เป้าหมาย: ≥${targets.quotationFollowUpMinPct || 95}%</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">งานสำคัญ (Critical) ไม่มีผู้รับผิดชอบ</span>
        <strong class="stat-value" style="color:${kpi.unassignedCriticalTasks > 0 ? 'var(--red)' : 'var(--green-deep)'}">${kpi.unassignedCriticalTasks} งาน</strong>
        <span class="stat-sub">เป้าหมาย: ต้องเป็น 0 งานเสมอ</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Weekly CEO Review สัปดาห์นี้</span>
        <strong class="stat-value">${kpi.weeklyReviewDone ? '1 / 1 ครั้ง' : '0 / 1 ครั้ง'}</strong>
        <span class="stat-sub">เป้าหมาย: ประชุมรีวิวระบบสัปดาห์ละ 1 ครั้ง</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">กำไรสุทธิสะสม (จากที่บันทึกจริง)</span>
        <strong class="stat-value">${kpi.hasFinancialData ? `${kpi.netProfit.toLocaleString()} ฿` : 'รอบันทึกบัญชี'}</strong>
        <span class="stat-sub">${kpi.roas !== null ? `Google Ads ROAS ${kpi.roas}x` : 'บันทึกในแท็บรายได้ & กำไร'}</span>
      </div>
    </div>

    <div class="card" style="margin-top:13px">
      <h3>แผนปฏิบัติการรายสัปดาห์ & บันทึก Weekly CEO Review</h3>
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">สัปดาห์เริ่มต้น (วันจันทร์)</label>
          <input type="date" class="input" id="revWeekInput" value="${esc(weekMonday)}">
        </div>
        <div class="form-group">
          <label class="form-label">เป้าหมายสำคัญ 3 ข้อของสัปดาห์นี้ (Weekly Execution Plan)</label>
          <input class="input" id="revFocusInput" placeholder="เช่น ตรวจสคริปต์ตอบเคส RAID กับ Admin, รีวิวแคมเปญ Ads">
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">คอขวดที่พบ / งานที่ส่งมอบให้ Manager & Admin สำเร็จ</label>
        <textarea class="input" id="revNotesInput" placeholder="สรุปผลการประชุม Weekly CEO Review"></textarea>
      </div>
      <div class="actions-row">
        <button class="btn" id="saveWeeklyReviewBtn">✓ บันทึกแผน & ยืนยันทำ Weekly CEO Review แล้ว</button>
      </div>
    </div>

    <div class="card">
      <h3>ประวัติแผนรายสัปดาห์และ CEO Review (${sortedReviews.length})</h3>
      ${sortedReviews.length === 0 ? `<div class="empty-state">ยังไม่มีบันทึก Weekly CEO Review</div>` : sortedReviews.map((r) => `
        <div class="list-item">
          <div class="list-item-body">
            <div class="list-item-title">สัปดาห์ ${esc(r.weekStart)} · ${esc(r.focus)}</div>
            <div class="list-item-meta">${esc(r.notes || '')}</div>
          </div>
          <button class="btn danger small" data-del-rev="${esc(r.id)}">ลบ</button>
        </div>
      `).join('')}
    </div>
  `;

  sub.querySelector('#saveWeeklyReviewBtn')?.addEventListener('click', async () => {
    const focus = sanitizeText(sub.querySelector('#revFocusInput').value, 240);
    if (!focus) {
      ctx.toast('กรุณาระบุเป้าหมายสำคัญของสัปดาห์');
      return;
    }
    const weekStart = sub.querySelector('#revWeekInput').value || weekMonday;
    await ctx.db.put('business_reviews', {
      id: `rev_${weekStart}`,
      weekStart,
      focus,
      notes: sanitizeText(sub.querySelector('#revNotesInput').value, 600),
      completedAt: new Date().toISOString()
    });
    ctx.toast('บันทึก Weekly Execution Plan & CEO Review แล้ว');
    renderBusinessModule(ctx);
  });

  sub.querySelectorAll('[data-del-rev]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await ctx.db.delete('business_reviews', btn.dataset.delRev);
      ctx.toast('ลบบันทึก Review แล้ว');
      renderBusinessModule(ctx);
    });
  });
}

function renderLeadsAndSalesSub(ctx, sub, bizConfig, leads, kpi) {
  const services = bizConfig?.services || [];
  const sortedLeads = leads.slice().sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

  // Service distribution
  const serviceCounts = {};
  leads.forEach((l) => {
    serviceCounts[l.service] = (serviceCounts[l.service] || 0) + 1;
  });

  sub.innerHTML = `
    <div class="grid-4" style="margin-bottom:13px">
      <div class="stat-card">
        <span class="stat-label">Lead / เคสที่บันทึก</span>
        <strong class="stat-value">${kpi.totalLeads}</strong>
        <span class="stat-sub">เคสทั้งหมดในระบบ</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">สัดส่วน Admin : CEO</span>
        <strong class="stat-value">${kpi.hasLeadData ? `${kpi.adminPct}% : ${kpi.ceoPct}%` : '-'}</strong>
        <span class="stat-sub">เป้า Admin ≥70% · CEO ≤25%</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">ติดตามใบเสนอราคาแล้ว</span>
        <strong class="stat-value">${kpi.quoteFollowUpPct !== null ? `${kpi.quoteFollowUpPct}%` : '-'}</strong>
        <span class="stat-sub">เป้าหมาย ≥95%</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">อัตราปิดการขาย (Conversion)</span>
        <strong class="stat-value">${kpi.conversionPct !== null ? `${kpi.conversionPct}%` : '-'}</strong>
        <span class="stat-sub">จากเคสที่ออกใบเสนอราคา</span>
      </div>
    </div>

    <div class="card">
      <h3>บันทึก Lead / เคสลูกค้าใหม่ (Lead & Quotation Follow-up Tracking)</h3>
      <div class="grid-3">
        <div class="form-group">
          <label class="form-label">รหัสเคส / ชื่อลูกค้า *</label>
          <input class="input" id="ldCustomer" placeholder="เช่น ATL-2401 คุณสมชาย (NAS Synology)">
        </div>
        <div class="form-group">
          <label class="form-label">ประเภทบริการ (10 บริการหลัก)</label>
          <select class="input" id="ldService">
            ${services.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">ช่องทางลูกค้าติดต่อ</label>
          <select class="input" id="ldChannel">
            ${CHANNELS.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="grid-4">
        <div class="form-group">
          <label class="form-label">ผู้รับเรื่องและตอบลูกค้า</label>
          <select class="input" id="ldHandledBy">
            <option value="admin1">Admin 1</option>
            <option value="admin2">Admin 2</option>
            <option value="manager">Manager</option>
            <option value="ceo">CEO (ตอบเอง)</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">สถานะเคส / การขาย</label>
          <select class="input" id="ldStage">
            ${LEAD_STAGES.map((st) => `<option value="${esc(st.value)}">${esc(st.label)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">มูลค่าประเมิน/เสนอราคา (บาท)</label>
          <input type="number" min="0" class="input" id="ldValue" placeholder="5000">
        </div>
        <div class="form-group">
          <label class="form-label">กำหนดติดตามใบเสนอราคา</label>
          <input type="date" class="input" id="ldFollowDate" value="${esc(toISODate())}">
        </div>
      </div>

      <div class="actions-row">
        <button class="btn" id="saveLeadBtn">+ บันทึก Lead เข้า Pipeline</button>
      </div>
    </div>

    ${leads.length > 0 ? `
      <div class="card">
        <h3>Sales KPI แยกรายบริการ</h3>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${Object.entries(serviceCounts).map(([srv, cnt]) => `<span class="pill">${esc(srv)}: ${cnt} เคส</span>`).join('')}
        </div>
      </div>
    ` : ''}

    <div class="card">
      <h3>รายการ Lead และการติดตามใบเสนอราคา (${sortedLeads.length})</h3>
      ${sortedLeads.length === 0 ? `<div class="empty-state">ยังไม่มีข้อมูล Lead ที่บันทึกไว้ เริ่มบันทึกเคสจริงเพื่อคำนวณสัดส่วน Admin/CEO และอัตราติดตามใบเสนอราคา</div>` : sortedLeads.map((l) => `
        <div class="list-item">
          <div class="list-item-body">
            <div class="list-item-title">${esc(l.customer)} · <span class="pill">${esc(l.service)}</span></div>
            <div class="list-item-meta">
              ช่องทาง: ${esc(l.channel)} · ผู้ดูแล: <strong>${esc(l.handledBy.toUpperCase())}</strong> · มูลค่า: ${l.estimatedThb ? Number(l.estimatedThb).toLocaleString() + ' ฿' : '-'}
              ${l.followUpDate ? ` · กำหนดติดตาม: ${esc(l.followUpDate)}` : ''}
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px">
              <select class="input" style="width:auto;padding:4px 8px;font-size:12px" data-stage-lead="${esc(l.id)}">
                ${LEAD_STAGES.map((st) => `<option value="${esc(st.value)}" ${l.stage === st.value ? 'selected' : ''}>${esc(st.label)}</option>`).join('')}
              </select>
              <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;cursor:pointer">
                <input type="checkbox" data-followup-lead="${esc(l.id)}" ${l.followUpCompleted ? 'checked' : ''}>
                ติดตามใบเสนอราคาแล้ว
              </label>
            </div>
          </div>
          <button class="btn danger small" data-del-lead="${esc(l.id)}">ลบ</button>
        </div>
      `).join('')}
    </div>
  `;

  sub.querySelector('#saveLeadBtn')?.addEventListener('click', async () => {
    const customer = sanitizeText(sub.querySelector('#ldCustomer').value, 200);
    if (!customer) {
      ctx.toast('กรุณาระบุรหัสเคสหรือชื่อลูกค้า');
      return;
    }
    const stage = sub.querySelector('#ldStage').value;
    await ctx.db.put('business_leads', {
      id: uid('lead'),
      customer,
      service: sub.querySelector('#ldService').value,
      channel: sub.querySelector('#ldChannel').value,
      handledBy: sub.querySelector('#ldHandledBy').value,
      stage,
      quoteSent: ['quoted', 'in_recovery', 'completed', 'lost'].includes(stage),
      estimatedThb: clampNumber(sub.querySelector('#ldValue').value, 0, 10000000, null),
      followUpDate: sub.querySelector('#ldFollowDate').value || '',
      followUpCompleted: false,
      createdAt: new Date().toISOString()
    });
    ctx.toast('บันทึก Lead เรียบร้อย');
    renderBusinessModule(ctx);
  });

  sub.querySelectorAll('[data-stage-lead]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      const lead = await ctx.db.get('business_leads', sel.dataset.stageLead);
      if (lead) {
        lead.stage = sel.value;
        if (['quoted', 'in_recovery', 'completed', 'lost'].includes(sel.value)) {
          lead.quoteSent = true;
        }
        await ctx.db.put('business_leads', lead);
        ctx.toast('อัปเดตสถานะเคสแล้ว');
        renderBusinessModule(ctx);
      }
    });
  });

  sub.querySelectorAll('[data-followup-lead]').forEach((cb) => {
    cb.addEventListener('change', async () => {
      const lead = await ctx.db.get('business_leads', cb.dataset.followupLead);
      if (lead) {
        lead.followUpCompleted = cb.checked;
        await ctx.db.put('business_leads', lead);
        ctx.toast('อัปเดตสถานะการติดตามใบเสนอราคาแล้ว');
        renderBusinessModule(ctx);
      }
    });
  });

  sub.querySelectorAll('[data-del-lead]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await ctx.db.delete('business_leads', btn.dataset.delLead);
      ctx.toast('ลบข้อมูล Lead แล้ว');
      renderBusinessModule(ctx);
    });
  });
}

function renderTasksAndTeamSub(ctx, sub, bizConfig, tasks, leads) {
  const team = bizConfig?.defaultTeam || [];
  const orphans = tasks.filter((t) => t.status !== 'done' && t.priority === 'critical' && (!t.assignee || t.assignee === 'unassigned'));

  const assigneeOptions = [
    { id: 'emp_admin_1', label: 'Admin 1', leadKey: 'admin1' },
    { id: 'emp_admin_2', label: 'Admin 2', leadKey: 'admin2' },
    { id: 'emp_tech_1', label: 'Technician 1', leadKey: 'tech1' },
    { id: 'emp_mgr_1', label: 'Manager 1', leadKey: 'manager' },
    { id: 'ceo', label: 'CEO', leadKey: 'ceo' },
    { id: 'unassigned', label: 'ยังไม่ระบุผู้รับผิดชอบ (Unassigned)', leadKey: '' }
  ];

  sub.innerHTML = `
    ${orphans.length > 0 ? `
      <div class="notice danger">
        ⚠️ <strong>แจ้งเตือน KPI:</strong> พบงานสำคัญระดับ Critical ที่ยังไม่มีผู้รับผิดชอบจำนวน <strong>${orphans.length} งาน</strong>! กรุณามอบหมายเจ้าของงานเพื่อให้บรรลุเป้า Zero Unassigned Critical Tasks
      </div>
    ` : `
      <div class="notice info">
        ✓ งานระดับ Critical ทุกงานมีผู้รับผิดชอบชัดเจน (0 Unassigned Critical Tasks)
      </div>
    `}

    <div class="card">
      <h3>มอบหมายงานในทีม ATL Recovery (Task Assignment)</h3>
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">รายละเอียดงาน *</label>
          <input class="input" id="btTitle" placeholder="เช่น ตรวจประเมิน RAID 5 ลูกค้าองค์กร, อัปเดตเทมเพลตใบเสนอราคา">
        </div>
        <div class="form-group">
          <label class="form-label">ผู้รับผิดชอบ (Assignee)</label>
          <select class="input" id="btAssignee">
            ${assigneeOptions.map((a) => `<option value="${esc(a.id)}">${esc(a.label)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">ความสำคัญ</label>
          <select class="input" id="btPriority">
            <option value="critical">Critical (งานด่วนสำคัญ — ต้องมีเจ้าภาพ)</option>
            <option value="high">High (สำคัญ)</option>
            <option value="normal" selected>Normal (งานทั่วไป)</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">กำหนดส่ง</label>
          <input type="date" class="input" id="btDue" value="${esc(toISODate())}">
        </div>
      </div>
      <div class="actions-row">
        <button class="btn" id="saveBizTaskBtn">+ มอบหมายงาน</button>
      </div>
    </div>

    <div class="card">
      <h3>ติดตามผลงานทีม (Employee Performance Tracking)</h3>
      ${team.map((member) => {
        const memberTasks = tasks.filter((t) => t.assignee === member.id);
        const doneCount = memberTasks.filter((t) => t.status === 'done').length;
        const opt = assigneeOptions.find((a) => a.id === member.id);
        const handledLeadsCount = opt?.leadKey ? leads.filter((l) => l.handledBy === opt.leadKey).length : 0;
        const pct = memberTasks.length ? Math.round((doneCount / memberTasks.length) * 100) : 0;
        return `
          <div class="list-item">
            <div class="list-item-body">
              <div class="list-item-title">${esc(member.name)} <span class="pill neutral">${esc(member.role)}</span></div>
              <div class="list-item-meta">KPI บทบาท: ${esc(member.targetKpi)}</div>
              <div class="list-item-meta">งานที่ได้รับมอบหมาย: เสร็จ ${doneCount}/${memberTasks.length} งาน (${pct}%) · เคสลูกค้าที่ดูแล: ${handledLeadsCount} เคส</div>
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <div class="card">
      <h3>รายการงานทีมทั้งหมด (${tasks.length})</h3>
      ${tasks.length === 0 ? `<div class="empty-state">ยังไม่มีงานที่มอบหมายในระบบ</div>` : tasks.map((t) => {
        const assigneeLabel = assigneeOptions.find((a) => a.id === t.assignee)?.label || t.assignee;
        const isOrphanCritical = t.status !== 'done' && t.priority === 'critical' && (!t.assignee || t.assignee === 'unassigned');
        return `
          <div class="list-item">
            <input type="checkbox" class="checkbox" data-toggle-bt="${esc(t.id)}" ${t.status === 'done' ? 'checked' : ''}>
            <div class="list-item-body">
              <div class="list-item-title ${t.status === 'done' ? 'done' : ''}">${esc(t.title)}</div>
              <div class="list-item-meta">ผู้รับผิดชอบ: <strong>${esc(assigneeLabel)}</strong> ${t.dueDate ? '· กำหนด ' + esc(t.dueDate) : ''}</div>
            </div>
            <span class="pill ${isOrphanCritical || t.priority === 'critical' ? 'red' : 'neutral'}">${esc(t.priority)}</span>
            <select class="input" style="width:auto;padding:4px 8px;font-size:12px" data-reassign-bt="${esc(t.id)}">
              ${assigneeOptions.map((a) => `<option value="${esc(a.id)}" ${t.assignee === a.id ? 'selected' : ''}>${esc(a.label)}</option>`).join('')}
            </select>
            <button class="btn danger small" data-del-bt="${esc(t.id)}">ลบ</button>
          </div>
        `;
      }).join('')}
    </div>
  `;

  sub.querySelector('#saveBizTaskBtn')?.addEventListener('click', async () => {
    const title = sanitizeText(sub.querySelector('#btTitle').value, 220);
    if (!title) {
      ctx.toast('กรุณากรอกรายละเอียดงาน');
      return;
    }
    await ctx.db.put('business_tasks', {
      id: uid('btask'),
      title,
      assignee: sub.querySelector('#btAssignee').value,
      priority: sub.querySelector('#btPriority').value,
      dueDate: sub.querySelector('#btDue').value || '',
      status: 'todo',
      createdAt: new Date().toISOString()
    });
    ctx.toast('มอบหมายงานเรียบร้อย');
    renderBusinessModule(ctx);
  });

  sub.querySelectorAll('[data-toggle-bt]').forEach((cb) => {
    cb.addEventListener('change', async () => {
      const task = await ctx.db.get('business_tasks', cb.dataset.toggleBt);
      if (task) {
        task.status = cb.checked ? 'done' : 'todo';
        await ctx.db.put('business_tasks', task);
        renderBusinessModule(ctx);
      }
    });
  });

  sub.querySelectorAll('[data-reassign-bt]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      const task = await ctx.db.get('business_tasks', sel.dataset.reassignBt);
      if (task) {
        task.assignee = sel.value;
        await ctx.db.put('business_tasks', task);
        ctx.toast('เปลี่ยนผู้รับผิดชอบงานแล้ว');
        renderBusinessModule(ctx);
      }
    });
  });

  sub.querySelectorAll('[data-del-bt]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await ctx.db.delete('business_tasks', btn.dataset.delBt);
      ctx.toast('ลบงานแล้ว');
      renderBusinessModule(ctx);
    });
  });
}

function renderRevenueSub(ctx, sub, bizConfig, financials, kpi) {
  const hist = bizConfig?.historicalReference || {};
  const currentMonth = toISODate().slice(0, 7);
  const sortedFin = financials.slice().sort((a, b) => String(b.month).localeCompare(String(a.month)));

  sub.innerHTML = `
    <div class="card card-cream">
      <div class="eyebrow">HISTORICAL BASELINE & MONTHLY TARGET REFERENCE</div>
      <h3 style="margin:4px 0">ค่าอ้างอิงในอดีต: ~${hist.approxCasesPerMonth || 150} เคส/เดือน · เฉลี่ย ~${(hist.approxAvgRevenuePerCaseThb || 5000).toLocaleString()} บาท/เคส · งบ Google Ads ~${(hist.approxGoogleAdsBudgetThb || 35000).toLocaleString()} บาท/เดือน</h3>
      <div class="muted">ใช้เป็นฐานตั้งเป้าหมายรายเดือนด้านล่าง ตัวเลขรายได้จริงจะแสดงเฉพาะข้อมูลที่คุณบันทึกเท่านั้น</div>
    </div>

    <div class="grid-4" style="margin-bottom:13px">
      <div class="stat-card">
        <span class="stat-label">รายได้รวมที่บันทึกจริง</span>
        <strong class="stat-value">${kpi.hasFinancialData ? `${kpi.totalRevenue.toLocaleString()} ฿` : '0 ฿'}</strong>
        <span class="stat-sub">รวม ${kpi.totalCases} เคส</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">กำไรสุทธิ (หลังหัก Ads & ต้นทุน)</span>
        <strong class="stat-value">${kpi.hasFinancialData ? `${kpi.netProfit.toLocaleString()} ฿` : '0 ฿'}</strong>
        <span class="stat-sub">ค่าโฆษณา ${kpi.totalAdsSpend.toLocaleString()} ฿</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">รายได้เฉลี่ยต่อเคสจริง</span>
        <strong class="stat-value">${kpi.avgRevenuePerCase !== null ? `${kpi.avgRevenuePerCase.toLocaleString()} ฿` : '-'}</strong>
        <span class="stat-sub">อ้างอิงเดิม ~5,000 ฿</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">ผลตอบแทนค่าโฆษณา (ROAS)</span>
        <strong class="stat-value">${kpi.roas !== null ? `${kpi.roas}x` : '-'}</strong>
        <span class="stat-sub">รายได้ ÷ งบ Google Ads</span>
      </div>
    </div>

    <div class="card">
      <h3>บันทึกเป้าหมายและผลประกอบการรายเดือน (Monthly Targets & Revenue/Profit)</h3>
      <div class="grid-3">
        <div class="form-group">
          <label class="form-label">เดือน (YYYY-MM)</label>
          <input type="month" class="input" id="finMonth" value="${esc(currentMonth)}">
        </div>
        <div class="form-group">
          <label class="form-label">เป้าหมายรายได้เดือนนี้ (บาท)</label>
          <input type="number" min="0" class="input" id="finTargetRev" value="750000">
        </div>
        <div class="form-group">
          <label class="form-label">จำนวนเคสจริงที่ปิดงาน (เคส)</label>
          <input type="number" min="0" class="input" id="finCases" placeholder="เช่น 155">
        </div>
      </div>
      <div class="grid-3">
        <div class="form-group">
          <label class="form-label">รายได้จริงเดือนนี้ (บาท) *</label>
          <input type="number" min="0" class="input" id="finRevenue" placeholder="เช่น 780000">
        </div>
        <div class="form-group">
          <label class="form-label">ค่าโฆษณา Google Ads จริง (บาท)</label>
          <input type="number" min="0" class="input" id="finAds" placeholder="35000">
        </div>
        <div class="form-group">
          <label class="form-label">ต้นทุนอะไหล่ / ปฏิบัติการอื่น (บาท)</label>
          <input type="number" min="0" class="input" id="finOpCost" placeholder="เช่น 180000">
        </div>
      </div>
      <div class="actions-row">
        <button class="btn" id="saveFinBtn">บันทึกข้อมูลรายเดือน</button>
      </div>
    </div>

    <div class="card">
      <h3>ตารางผลประกอบการรายเดือนที่บันทึกไว้ (${sortedFin.length})</h3>
      ${sortedFin.length === 0 ? `<div class="empty-state">ยังไม่มีข้อมูลรายได้จริงที่บันทึกไว้</div>` : sortedFin.map((f) => {
        const profit = (Number(f.revenueThb) || 0) - (Number(f.googleAdsSpendThb) || 0) - (Number(f.operatingCostThb) || 0);
        const targetPct = f.targetRevenueThb > 0 ? Math.min(100, Math.round(((Number(f.revenueThb) || 0) / f.targetRevenueThb) * 100)) : 0;
        return `
          <div class="list-item">
            <div class="list-item-body">
              <div class="list-item-title">เดือน ${esc(f.month)} · รายได้จริง ${Number(f.revenueThb || 0).toLocaleString()} ฿ (${targetPct}% ของเป้า ${Number(f.targetRevenueThb || 0).toLocaleString()} ฿)</div>
              <div class="list-item-meta">จำนวน ${f.casesCount || 0} เคส · Google Ads ${Number(f.googleAdsSpendThb || 0).toLocaleString()} ฿ · ต้นทุนอื่น ${Number(f.operatingCostThb || 0).toLocaleString()} ฿ · <strong>กำไรสุทธิ ${profit.toLocaleString()} ฿</strong></div>
              <div class="progress-track"><div class="progress-fill" style="width:${targetPct}%"></div></div>
            </div>
            <button class="btn danger small" data-del-fin="${esc(f.id)}">ลบ</button>
          </div>
        `;
      }).join('')}
    </div>
  `;

  sub.querySelector('#saveFinBtn')?.addEventListener('click', async () => {
    const month = sub.querySelector('#finMonth').value || currentMonth;
    const revenueThb = clampNumber(sub.querySelector('#finRevenue').value, 0, 100000000, null);
    if (revenueThb === null) {
      ctx.toast('กรุณากรอกรายได้จริงของเดือนที่ต้องการบันทึก');
      return;
    }
    await ctx.db.put('business_financials', {
      id: `fin_${month}`,
      month,
      targetRevenueThb: clampNumber(sub.querySelector('#finTargetRev').value, 0, 100000000, 750000),
      casesCount: clampNumber(sub.querySelector('#finCases').value, 0, 100000, 0),
      revenueThb,
      googleAdsSpendThb: clampNumber(sub.querySelector('#finAds').value, 0, 50000000, 0),
      operatingCostThb: clampNumber(sub.querySelector('#finOpCost').value, 0, 100000000, 0),
      updatedAt: new Date().toISOString()
    });
    ctx.toast(`บันทึกผลประกอบการเดือน ${month} เรียบร้อย`);
    renderBusinessModule(ctx);
  });

  sub.querySelectorAll('[data-del-fin]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await ctx.db.delete('business_financials', btn.dataset.delFin);
      ctx.toast('ลบข้อมูลรายเดือนแล้ว');
      renderBusinessModule(ctx);
    });
  });
}

function renderRoadmapAndChecklistSub(ctx, sub, goals, checklist) {
  const sortedGoals = goals.slice().sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const doneChecks = checklist.filter((c) => c.done).length;

  sub.innerHTML = `
    <div class="card">
      <h3>เป้าหมายธุรกิจและแผนพัฒนา 6 เดือน (Business Goals)</h3>
      ${sortedGoals.map((g) => `
        <div class="list-item" style="align-items:center">
          <div class="list-item-body">
            <div class="list-item-title"><span class="pill gold">${esc(g.phase)}</span> ${esc(g.title)}</div>
            <div class="list-item-meta">ตัวชี้วัด: ${esc(g.targetMetric)} · ความคืบหน้า ${g.progressPct || 0}%</div>
            <div class="progress-track"><div class="progress-fill" style="width:${g.progressPct || 0}%"></div></div>
          </div>
          <input type="number" min="0" max="100" step="10" class="input" style="width:82px;text-align:center" data-goal-pct="${esc(g.id)}" value="${esc(g.progressPct || 0)}" aria-label="ความคืบหน้า ${esc(g.phase)}">
        </div>
      `).join('')}
    </div>

    <div class="card">
      <div class="row-wrap" style="margin-bottom:8px">
        <div>
          <h3>Business Improvement Checklist (${doneChecks}/${checklist.length})</h3>
          <span class="muted">รายการพัฒนาระบบมาตรฐาน SOP และการส่งมอบงานให้ทีม</span>
        </div>
      </div>

      <div style="display:flex;gap:8px;margin-bottom:12px">
        <input class="input" id="newChkInput" placeholder="เพิ่มรายการปรับปรุงระบบใหม่ เช่น สร้าง Dashboard รายงานเคสด่วน...">
        <button class="btn secondary" id="addChkBtn" style="white-space:nowrap">+ เพิ่ม</button>
      </div>

      ${checklist.map((c) => `
        <div class="list-item">
          <input type="checkbox" class="checkbox" data-toggle-chk="${esc(c.id)}" ${c.done ? 'checked' : ''}>
          <div class="list-item-body">
            <div class="list-item-title ${c.done ? 'done' : ''}">${esc(c.title)}</div>
            <div class="list-item-meta">หมวด: ${esc(c.category || 'Operations')}</div>
          </div>
          <button class="btn danger small" data-del-chk="${esc(c.id)}">ลบ</button>
        </div>
      `).join('')}
    </div>
  `;

  sub.querySelectorAll('[data-goal-pct]').forEach((inp) => {
    inp.addEventListener('change', async () => {
      const g = await ctx.db.get('business_goals', inp.dataset.goalPct);
      if (g) {
        g.progressPct = clampNumber(inp.value, 0, 100, 0);
        g.status = g.progressPct >= 100 ? 'done' : g.progressPct > 0 ? 'in_progress' : 'pending';
        await ctx.db.put('business_goals', g);
        ctx.toast('อัปเดตความคืบหน้าเป้าหมาย 6 เดือนแล้ว');
        renderBusinessModule(ctx);
      }
    });
  });

  sub.querySelector('#addChkBtn')?.addEventListener('click', async () => {
    const title = sanitizeText(sub.querySelector('#newChkInput').value, 240);
    if (!title) return;
    await ctx.db.put('business_checklist', {
      id: uid('chk'),
      category: 'Custom SOP',
      title,
      done: false
    });
    ctx.toast('เพิ่มรายการใน Checklist แล้ว');
    renderBusinessModule(ctx);
  });

  sub.querySelectorAll('[data-toggle-chk]').forEach((cb) => {
    cb.addEventListener('change', async () => {
      const item = await ctx.db.get('business_checklist', cb.dataset.toggleChk);
      if (item) {
        item.done = cb.checked;
        await ctx.db.put('business_checklist', item);
        renderBusinessModule(ctx);
      }
    });
  });

  sub.querySelectorAll('[data-del-chk]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await ctx.db.delete('business_checklist', btn.dataset.delChk);
      renderBusinessModule(ctx);
    });
  });
}
