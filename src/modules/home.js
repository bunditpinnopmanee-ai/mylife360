/**
 * MyLife 360 — Home (Daily Compass) Module
 * Combines today's live schedule, personal priorities, health pulse, and ATL Recovery CEO snapshot.
 */

import {
  esc,
  toISODate,
  formatThaiDate,
  getEventsForDate,
  calculateWeeklyHealthSummary,
  calculateBusinessKpis
} from '../utils.js';

const CATEGORY_LABELS = {
  personal: 'ส่วนตัว',
  commute: 'เดินทาง',
  work: 'งานหลัก',
  business: 'บริหาร ATL',
  email: 'อีเมล',
  health: 'สุขภาพ',
  exercise: 'ออกกำลังกาย',
  partner: 'คนรัก · Date Night',
  social: 'เพื่อน & สังคม',
  hobby: 'งานอดิเรก',
  vacation: 'ทริปพักผ่อน',
  discover: 'Discover'
};

export async function renderHomeModule(ctx) {
  const { db, container, navigateTo, openEventModal } = ctx;
  const todayIso = toISODate();
  const now = new Date();
  const dow = now.getDay();
  const currentHm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const [
    profile,
    templates,
    events,
    tasks,
    healthMetrics,
    workouts,
    bizLeads,
    bizTasks,
    bizFinancials,
    bizReviews
  ] = await Promise.all([
    db.get('meta', 'owner_profile'),
    db.getAll('schedule_templates'),
    db.getAll('calendar_events'),
    db.getAll('tasks'),
    db.getAll('health_metrics'),
    db.getAll('workouts'),
    db.getAll('business_leads'),
    db.getAll('business_tasks'),
    db.getAll('business_financials'),
    db.getAll('business_reviews')
  ]);

  const weekdayBlocks = templates
    .filter((t) => t.templateType === 'weekday')
    .sort((a, b) => String(a.startTime).localeCompare(String(b.startTime)));
  const todayEvening = templates.find((t) => t.templateType === 'evening' && Number(t.dayOfWeek) === dow);
  const todayEvents = getEventsForDate(events, todayIso);
  const openLifeTasks = tasks.filter((t) => !t.done);

  const todayMetric = healthMetrics
    .filter((m) => m.date === todayIso)
    .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))[0];

  const weeklyHealth = calculateWeeklyHealthSummary(workouts, healthMetrics, todayIso);
  const bizKpi = calculateBusinessKpis({
    leads: bizLeads,
    tasks: bizTasks,
    financials: bizFinancials,
    reviews: bizReviews
  });

  const isWorkday = dow >= 1 && dow <= 5;
  const isSaturday = dow === 6;

  let activeTimeline = [];
  if (isWorkday) {
    activeTimeline = [...weekdayBlocks];
  } else if (isSaturday) {
    activeTimeline = weekdayBlocks.filter((b) => b.startTime < '13:30');
  }
  if (todayEvening) {
    activeTimeline.push({
      id: todayEvening.id,
      startTime: todayEvening.startTime,
      endTime: todayEvening.endTime,
      title: todayEvening.title,
      category: todayEvening.category
    });
  }

  const nextBlock = activeTimeline.find((b) => (b.endTime || b.startTime) >= currentHm) || activeTimeline[0];

  const stepsToday = todayMetric?.steps ?? 0;
  const stepsTarget = profile?.dailyStepsTarget || 8000;
  const stepsPct = Math.min(100, Math.round((stepsToday / stepsTarget) * 100));

  const aerobicTarget = profile?.weeklyAerobicMinutesTarget || 150;
  const aerobicPct = Math.min(100, Math.round((weeklyHealth.aerobicMinutes / aerobicTarget) * 100));

  container.innerHTML = `
    <div class="card card-mint">
      <div class="row-wrap">
        <div>
          <div class="eyebrow">DAILY COMPASS · เข็มทิศชีวิตวันนี้</div>
          <h2 style="margin:4px 0 2px;font-size:21px">${esc(formatThaiDate(todayIso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</h2>
          <div class="muted">${esc(profile?.homeArea || 'สำโรง')} ⇄ ${esc(profile?.workplace || 'อโศก')} (~${esc(profile?.commuteMinutes || 40)} นาที/เที่ยว) · เป้าหมายเลิกงาน ${esc(profile?.officeDeparture || '18:30')}</div>
        </div>
        <span class="pill">${dow === 0 ? 'วันพักผ่อนเต็มวัน' : isSaturday ? 'เสาร์ครึ่งวัน & งานอดิเรก' : 'วันทำงานปกติ'}</span>
      </div>
      ${nextBlock ? `
        <div style="margin-top:12px;padding:11px 13px;background:#ffffff;border-radius:13px;border:1px solid var(--mint-strong)" class="row-wrap">
          <div>
            <span class="eyebrow">ช่วงเวลาสำคัญถัดไป</span>
            <div style="font-weight:700;margin-top:2px">${esc(nextBlock.startTime)}${nextBlock.endTime ? '–' + esc(nextBlock.endTime) : ''} · ${esc(nextBlock.title)}</div>
          </div>
          <span class="pill">${esc(CATEGORY_LABELS[nextBlock.category] || nextBlock.category)}</span>
        </div>
      ` : ''}
      <div class="actions-row" style="margin-top:12px">
        <button class="btn small" id="homeQuickAddEvent">+ เพิ่มนัดหมาย</button>
        <button class="btn secondary small" id="homeGoHealth">+ บันทึกสุขภาพวันนี้</button>
        <button class="btn secondary small" id="homeGoBiz">ตรวจ CEO Dashboard</button>
        <button class="btn outline small" id="homeGoDiscover">ค้นหาร้าน & อีเวนต์กรุงเทพฯ</button>
      </div>
    </div>

    <div class="grid-4">
      <div class="stat-card">
        <span class="stat-label">ก้าวเดินวันนี้</span>
        <strong class="stat-value">${stepsToday.toLocaleString()}</strong>
        <span class="stat-sub">เป้าหมาย ${stepsTarget.toLocaleString()}+ ก้าว</span>
        <div class="progress-track"><div class="progress-fill" style="width:${stepsPct}%"></div></div>
      </div>
      <div class="stat-card">
        <span class="stat-label">คาร์ดิโอสัปดาห์นี้</span>
        <strong class="stat-value">${weeklyHealth.aerobicMinutes} นาที</strong>
        <span class="stat-sub">เป้า ≥${aerobicTarget} นาที · เวท ${weeklyHealth.strengthDays}/${profile?.weeklyStrengthDaysTarget || 2} วัน</span>
        <div class="progress-track"><div class="progress-fill" style="width:${aerobicPct}%"></div></div>
      </div>
      <div class="stat-card">
        <span class="stat-label">นัดหมาย & งานวันนี้</span>
        <strong class="stat-value">${todayEvents.length} นัด</strong>
        <span class="stat-sub">เช็กลิสต์ค้าง ${openLifeTasks.length} รายการ</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">ATL · งานด่วนไร้เจ้าของ</span>
        <strong class="stat-value" style="color:${bizKpi.unassignedCriticalTasks > 0 ? 'var(--red)' : 'var(--green-deep)'}">${bizKpi.unassignedCriticalTasks} งาน</strong>
        <span class="stat-sub">${bizKpi.hasLeadData ? `Admin ดูแล ${bizKpi.adminPct}% (เป้า ≥70%)` : 'รอเริ่มบันทึกเคสจริง'}</span>
      </div>
    </div>

    <div class="split-2" style="margin-top:14px">
      <div>
        <div class="section-header">
          <h2>ตารางเวลาและนัดหมายวันนี้</h2>
          <button class="btn outline small" id="homeViewFullCal">เปิดปฏิทินเต็ม</button>
        </div>
        <div class="card">
          ${todayEvents.length > 0 ? `
            <div style="margin-bottom:10px">
              <div class="eyebrow" style="margin-bottom:6px">นัดหมายในปฏิทิน (Local Calendar)</div>
              ${todayEvents.map((ev) => `
                <div class="list-item">
                  <div class="list-item-body">
                    <div class="list-item-title">${esc(ev.startTime || 'ทั้งวัน')}${ev.endTime ? '–' + esc(ev.endTime) : ''} · ${esc(ev.title)}</div>
                    <div class="list-item-meta">${esc(ev.location || 'ไม่ระบุสถานที่')} ${ev.recurrence && ev.recurrence !== 'none' ? '· เกิดซ้ำ' : ''}</div>
                  </div>
                  <span class="pill gold">${esc(CATEGORY_LABELS[ev.category] || ev.category)}</span>
                </div>
              `).join('')}
            </div>
          ` : ''}
          <div class="eyebrow" style="margin-bottom:6px">ตารางกิจวัตรมาตรฐาน (${dow === 0 ? 'วันอาทิตย์' : isSaturday ? 'วันเสาร์' : 'จันทร์–ศุกร์'})</div>
          ${activeTimeline.map((item) => `
            <div class="list-item">
              <span class="pill neutral" style="min-width:88px;justify-content:center">${esc(item.startTime)}${item.endTime ? '–' + esc(item.endTime) : ''}</span>
              <div class="list-item-body">
                <div class="list-item-title">${esc(item.title)}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div>
        <div class="section-header">
          <h2>ลำดับความสำคัญของชีวิต</h2>
          <span class="pill">5 Priorities</span>
        </div>
        <div class="card card-cream">
          ${(profile?.priorities || []).map((p, idx) => `
            <div class="list-item">
              <span class="pill gold">#${idx + 1}</span>
              <div class="list-item-body">
                <div class="list-item-title">${esc(p)}</div>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="card">
          <h3>สรุปเป้าหมายสมดุลประจำสัปดาห์</h3>
          <div class="list-item">
            <div class="list-item-body">
              <div class="list-item-title">เวลานอนเป้าหมาย</div>
              <div class="list-item-meta">${esc(profile?.sleepTarget || '00:30')} – ${esc(profile?.wakeTime || '08:30')} (เฉลี่ยสัปดาห์นี้ ${weeklyHealth.avgSleep || '-'} ชม.)</div>
            </div>
            <span class="pill">8 ชม.</span>
          </div>
          <div class="list-item">
            <div class="list-item-body">
              <div class="list-item-title">กิจกรรมเย็นวันนี้</div>
              <div class="list-item-meta">${esc(todayEvening ? `${todayEvening.startTime} · ${todayEvening.title}` : 'พักผ่อนตามอัธยาศัย')}</div>
            </div>
            <span class="pill">${esc(todayEvening?.dayLabel || '')}</span>
          </div>
          <div class="list-item">
            <div class="list-item-body">
              <div class="list-item-title">Weekly CEO Review (ATL Recovery)</div>
              <div class="list-item-meta">เป้าหมายประชุมรีวิวทีมสัปดาห์ละ 1 ครั้ง</div>
            </div>
            <span class="pill ${bizKpi.weeklyReviewDone ? '' : 'gold'}">${bizKpi.weeklyReviewDone ? 'รีวิวแล้ว' : 'รอรีวิวสัปดาห์นี้'}</span>
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#homeQuickAddEvent')?.addEventListener('click', () => openEventModal({ date: todayIso }));
  container.querySelector('#homeGoHealth')?.addEventListener('click', () => navigateTo('health'));
  container.querySelector('#homeGoBiz')?.addEventListener('click', () => navigateTo('business'));
  container.querySelector('#homeGoDiscover')?.addEventListener('click', () => navigateTo('discover'));
  container.querySelector('#homeViewFullCal')?.addEventListener('click', () => navigateTo('life'));
}
