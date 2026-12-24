/**
 * MyLife 360 — Module A: My Life & Section 4: Local Calendar
 *
 * Includes:
 * 1. Full Local Calendar (Daily, Weekly, Monthly views) with Recurring Events & Reminders
 * 2. Customizable Working Schedule & Evening/Weekend Activities
 * 3. Categorized Task Checklist (Work, Email, Partner, Social, Hobby, Personal)
 * 4. Vacation & Relaxation Planner (with 1-click sync into Local Calendar)
 * 5. Weekly Life Scorecard (auto-linked metrics + manual weekly scoring)
 */

import {
  uid,
  esc,
  sanitizeText,
  toISODate,
  parseLocalDate,
  addDays,
  startOfWeekMonday,
  getWeekDates,
  getMonthGridDates,
  formatThaiDate,
  getEventsForDate,
  calculateWeeklyHealthSummary
} from '../utils.js';

export const EVENT_CATEGORIES = [
  { value: 'work', label: 'งานบริหาร / ลูกค้าสำคัญ' },
  { value: 'email', label: 'รอบตอบอีเมล (Email Session)' },
  { value: 'partner', label: 'คนรัก / Date Night' },
  { value: 'social', label: 'เพื่อน / สังคม / Networking' },
  { value: 'hobby', label: 'งานอดิเรก / เทคโนโลยี' },
  { value: 'exercise', label: 'ออกกำลังกาย' },
  { value: 'business', label: 'นัดหมายธุรกิจ ATL' },
  { value: 'vacation', label: 'ท่องเที่ยว / พักผ่อน' },
  { value: 'discover', label: 'กิจกรรมจาก Discover' },
  { value: 'personal', label: 'นัดหมายส่วนตัว / เตือนความจำ' }
];

export const RECURRENCE_OPTIONS = [
  { value: 'none', label: 'ครั้งเดียว (ไม่เกิดซ้ำ)' },
  { value: 'daily', label: 'ทุกวัน (Daily)' },
  { value: 'weekdays', label: 'จันทร์–ศุกร์ (Weekdays)' },
  { value: 'weekly', label: 'ทุกสัปดาห์ในวันนี้ (Weekly)' },
  { value: 'monthly', label: 'ทุกเดือนในวันที่เดียวกัน (Monthly)' }
];

const state = {
  subTab: 'calendar',        // 'calendar' | 'routine' | 'tasks' | 'vacation' | 'scorecard'
  calendarView: 'daily',     // 'daily' | 'weekly' | 'monthly'
  selectedDate: toISODate(),
  showRoutineInDaily: true,
  taskFilter: 'all'
};

function categoryLabel(val) {
  return EVENT_CATEGORIES.find((c) => c.value === val)?.label || val || 'ทั่วไป';
}

export async function renderMyLifeModule(ctx) {
  const { db, container, toast, openModal, closeModal } = ctx;

  const [events, templates, tasks, vacations, scorecardState, workouts, healthMetrics] = await Promise.all([
    db.getAll('calendar_events'),
    db.getAll('schedule_templates'),
    db.getAll('tasks'),
    db.getAll('vacations'),
    db.get('meta', 'scorecard_state'),
    db.getAll('workouts'),
    db.getAll('health_metrics')
  ]);

  const weekdayBlocks = templates
    .filter((t) => t.templateType === 'weekday')
    .sort((a, b) => String(a.startTime).localeCompare(String(b.startTime)));
  const eveningBlocks = templates
    .filter((t) => t.templateType === 'evening')
    .sort((a, b) => Number(a.order ?? a.dayOfWeek) - Number(b.order ?? b.dayOfWeek));

  container.innerHTML = `
    <div class="row-wrap" style="margin-bottom:8px">
      <div>
        <div class="eyebrow">MODULE A · PERSONAL PLANNER & LOCAL CALENDAR</div>
        <h2 style="margin:2px 0 0">My Life · ตารางชีวิตและปฏิทินส่วนตัว</h2>
      </div>
      <button class="btn small" id="lifeAddEventBtn">+ เพิ่มนัดหมายปฏิทิน</button>
    </div>

    <div class="subnav" role="tablist">
      <button class="subnav-btn ${state.subTab === 'calendar' ? 'active' : ''}" data-subtab="calendar">ปฏิทิน (รายวัน/สัปดาห์/เดือน)</button>
      <button class="subnav-btn ${state.subTab === 'routine' ? 'active' : ''}" data-subtab="routine">ตารางกิจวัตร & กิจกรรมเย็น</button>
      <button class="subnav-btn ${state.subTab === 'tasks' ? 'active' : ''}" data-subtab="tasks">เช็กลิสต์งาน (${tasks.filter((t) => !t.done).length})</button>
      <button class="subnav-btn ${state.subTab === 'vacation' ? 'active' : ''}" data-subtab="vacation">วางแผนทริปพักผ่อน</button>
      <button class="subnav-btn ${state.subTab === 'scorecard' ? 'active' : ''}" data-subtab="scorecard">Weekly Life Scorecard</button>
    </div>

    <div id="lifeSubContent"></div>
  `;

  container.querySelectorAll('[data-subtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.subTab = btn.dataset.subtab;
      renderMyLifeModule(ctx);
    });
  });

  container.querySelector('#lifeAddEventBtn')?.addEventListener('click', () => {
    openCalendarEventModal(ctx, { date: state.selectedDate });
  });

  const sub = container.querySelector('#lifeSubContent');

  if (state.subTab === 'calendar') {
    renderCalendarSubView(ctx, sub, events, weekdayBlocks, eveningBlocks);
  } else if (state.subTab === 'routine') {
    renderRoutineSubView(ctx, sub, weekdayBlocks, eveningBlocks);
  } else if (state.subTab === 'tasks') {
    renderTasksSubView(ctx, sub, tasks);
  } else if (state.subTab === 'vacation') {
    renderVacationSubView(ctx, sub, vacations);
  } else if (state.subTab === 'scorecard') {
    renderScorecardSubView(ctx, sub, scorecardState, events, workouts, healthMetrics);
  }
}

function renderCalendarSubView(ctx, sub, events, weekdayBlocks, eveningBlocks) {
  const todayIso = toISODate();
  const selParsed = parseLocalDate(state.selectedDate);

  let bodyHtml = '';
  if (state.calendarView === 'daily') {
    const dayEvents = getEventsForDate(events, state.selectedDate);
    const dow = selParsed.getDay();
    const eveningForDay = eveningBlocks.find((e) => Number(e.dayOfWeek) === dow);
    const routineForDay = dow >= 1 && dow <= 5
      ? weekdayBlocks
      : dow === 6
        ? weekdayBlocks.filter((b) => b.startTime < '13:30')
        : [];

    bodyHtml = `
      <div class="card">
        <div class="row-wrap" style="margin-bottom:10px">
          <div>
            <h3>${esc(formatThaiDate(state.selectedDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</h3>
            <span class="muted">นัดหมาย ${dayEvents.length} รายการ</span>
          </div>
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer">
            <input type="checkbox" id="toggleRoutineOverlay" ${state.showRoutineInDaily ? 'checked' : ''}>
            แสดงตารางกิจวัตรร่วมด้วย
          </label>
        </div>

        ${dayEvents.length === 0 ? `<div class="empty-state" style="margin-bottom:12px">ยังไม่มีนัดหมายพิเศษในวันนี้ กด "+ เพิ่มนัดหมายปฏิทิน" เพื่อบันทึก</div>` : `
          <div style="margin-bottom:14px">
            <div class="eyebrow" style="margin-bottom:6px">นัดหมายและกิจกรรมที่บันทึกไว้</div>
            ${dayEvents.map((ev) => `
              <div class="list-item">
                <div class="list-item-body">
                  <div class="list-item-title">${esc(ev.startTime || 'ทั้งวัน')}${ev.endTime ? '–' + esc(ev.endTime) : ''} · ${esc(ev.title)}</div>
                  <div class="list-item-meta">
                    ${esc(categoryLabel(ev.category))}
                    ${ev.location ? ' · 📍 ' + esc(ev.location) : ''}
                    ${ev.recurrence && ev.recurrence !== 'none' ? ' · ↻ เกิดซ้ำ (' + esc(ev.recurrence) + ')' : ''}
                    ${ev.reminder ? ' · 🔔 แจ้งเตือน' : ''}
                  </div>
                  ${ev.notes ? `<div class="smallprint" style="margin-top:3px">${esc(ev.notes)}</div>` : ''}
                </div>
                <div style="display:flex;gap:6px">
                  <button class="btn outline small" data-edit-ev="${esc(ev.id)}">แก้ไข</button>
                  <button class="btn danger small" data-del-ev="${esc(ev.id)}">ลบ</button>
                </div>
              </div>
            `).join('')}
          </div>
        `}

        ${state.showRoutineInDaily ? `
          <div>
            <div class="eyebrow" style="margin-bottom:6px">กิจวัตรประจำวันและแผนช่วงเย็น</div>
            ${routineForDay.map((r) => `
              <div class="list-item">
                <span class="pill neutral">${esc(r.startTime)}–${esc(r.endTime)}</span>
                <div class="list-item-body">
                  <div class="list-item-title">${esc(r.title)}</div>
                </div>
              </div>
            `).join('')}
            ${eveningForDay ? `
              <div class="list-item">
                <span class="pill gold">${esc(eveningForDay.startTime)}–${esc(eveningForDay.endTime)}</span>
                <div class="list-item-body">
                  <div class="list-item-title">${esc(eveningForDay.title)}</div>
                  <div class="list-item-meta">${esc(eveningForDay.notes || '')}</div>
                </div>
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>
    `;
  } else if (state.calendarView === 'weekly') {
    const weekDates = getWeekDates(state.selectedDate);
    bodyHtml = `
      <div class="card">
        <h3>สัปดาห์ ${esc(formatThaiDate(weekDates[0], { day: 'numeric', month: 'short' }))} – ${esc(formatThaiDate(weekDates[6], { day: 'numeric', month: 'short', year: 'numeric' }))}</h3>
        <div class="week-grid" style="margin-top:10px">
          ${weekDates.map((dIso) => {
            const evs = getEventsForDate(events, dIso);
            const dow = parseLocalDate(dIso).getDay();
            const eve = eveningBlocks.find((e) => Number(e.dayOfWeek) === dow);
            return `
              <div class="week-day-col ${dIso === todayIso ? 'today' : ''}" data-pick-date="${dIso}" style="cursor:pointer">
                <div class="row" style="margin-bottom:6px">
                  <strong style="font-size:12.5px">${esc(formatThaiDate(dIso, { weekday: 'short', day: 'numeric', month: 'short' }))}</strong>
                  ${dIso === todayIso ? '<span class="pill" style="font-size:9.5px;padding:2px 6px">วันนี้</span>' : ''}
                </div>
                ${eve ? `<div class="cal-dot-chip" style="background:var(--gold-bg);color:var(--gold);margin-bottom:4px">★ ${esc(eve.title)}</div>` : ''}
                ${evs.length ? evs.map((e) => `
                  <div class="cal-dot-chip" style="margin-bottom:3px">${esc(e.startTime || '')} ${esc(e.title)}</div>
                `).join('') : '<div class="smallprint">ไม่มีนัดพิเศษ</div>'}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  } else {
    const year = selParsed.getFullYear();
    const month = selParsed.getMonth();
    const monthTitle = selParsed.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' });
    const cells = getMonthGridDates(year, month);
    const weekdayHeaders = ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'];

    bodyHtml = `
      <div class="card">
        <h3>ปฏิทินรายเดือน · ${esc(monthTitle)}</h3>
        <p class="muted" style="margin:2px 0 10px">แตะวันที่เพื่อดูรายละเอียดรายวัน หรือเพิ่มนัดหมายใหม่</p>
        <div class="month-grid">
          ${weekdayHeaders.map((w) => `<div class="month-weekday">${w}</div>`).join('')}
          ${cells.map((cell) => {
            const evs = getEventsForDate(events, cell.date);
            const classes = [
              'month-cell',
              cell.inCurrentMonth ? '' : 'other-month',
              cell.date === todayIso ? 'today' : '',
              cell.date === state.selectedDate ? 'selected' : ''
            ].filter(Boolean).join(' ');
            return `
              <div class="${classes}" data-pick-date="${cell.date}">
                <div class="month-day-num">${cell.dayNumber}</div>
                ${evs.slice(0, 2).map((e) => `<div class="cal-dot-chip">${esc(e.title)}</div>`).join('')}
                ${evs.length > 2 ? `<div class="smallprint" style="font-size:9px">+${evs.length - 2} รายการ</div>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  sub.innerHTML = `
    <div class="calendar-toolbar">
      <div style="display:flex;gap:6px">
        <button class="btn ${state.calendarView === 'daily' ? '' : 'outline'} small" data-calview="daily">รายวัน</button>
        <button class="btn ${state.calendarView === 'weekly' ? '' : 'outline'} small" data-calview="weekly">รายสัปดาห์</button>
        <button class="btn ${state.calendarView === 'monthly' ? '' : 'outline'} small" data-calview="monthly">รายเดือน</button>
      </div>
      <div style="display:flex;gap:6px;align-items:center">
        <button class="btn outline small" id="calPrevBtn">◀</button>
        <input type="date" class="input" id="calDatePicker" value="${esc(state.selectedDate)}" style="width:auto;padding:5px 9px;font-size:12.5px">
        <button class="btn secondary small" id="calTodayBtn">วันนี้</button>
        <button class="btn outline small" id="calNextBtn">▶</button>
      </div>
    </div>
    ${bodyHtml}
  `;

  sub.querySelectorAll('[data-calview]').forEach((b) => {
    b.addEventListener('click', () => {
      state.calendarView = b.dataset.calview;
      renderMyLifeModule(ctx);
    });
  });

  const stepDays = state.calendarView === 'daily' ? 1 : state.calendarView === 'weekly' ? 7 : 30;
  sub.querySelector('#calPrevBtn')?.addEventListener('click', () => {
    state.selectedDate = addDays(state.selectedDate, -stepDays);
    renderMyLifeModule(ctx);
  });
  sub.querySelector('#calNextBtn')?.addEventListener('click', () => {
    state.selectedDate = addDays(state.selectedDate, stepDays);
    renderMyLifeModule(ctx);
  });
  sub.querySelector('#calTodayBtn')?.addEventListener('click', () => {
    state.selectedDate = toISODate();
    renderMyLifeModule(ctx);
  });
  sub.querySelector('#calDatePicker')?.addEventListener('change', (e) => {
    if (e.target.value) {
      state.selectedDate = e.target.value;
      renderMyLifeModule(ctx);
    }
  });
  sub.querySelector('#toggleRoutineOverlay')?.addEventListener('change', (e) => {
    state.showRoutineInDaily = e.target.checked;
    renderMyLifeModule(ctx);
  });

  sub.querySelectorAll('[data-pick-date]').forEach((el) => {
    el.addEventListener('click', () => {
      state.selectedDate = el.dataset.pickDate;
      state.calendarView = 'daily';
      renderMyLifeModule(ctx);
    });
  });

  sub.querySelectorAll('[data-edit-ev]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const existing = await ctx.db.get('calendar_events', btn.dataset.editEv);
      if (existing) openCalendarEventModal(ctx, existing);
    });
  });

  sub.querySelectorAll('[data-del-ev]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await ctx.db.delete('calendar_events', btn.dataset.delEv);
      ctx.toast('ลบนัดหมายเรียบร้อยแล้ว');
      renderMyLifeModule(ctx);
    });
  });
}

function renderRoutineSubView(ctx, sub, weekdayBlocks, eveningBlocks) {
  sub.innerHTML = `
    <div class="notice info">
      ปรับแต่งตารางเวลาทำงานประจำวัน (08:30–19:10) และกิจกรรมช่วงเย็น/วันหยุดได้ตามไลฟ์สไตล์ของคุณ ข้อมูลจะซิงก์ไปแสดงในหน้า Daily Compass และปฏิทินรายวันทันที
    </div>

    <div class="card">
      <div class="row-wrap" style="margin-bottom:8px">
        <h3>ตารางวันทำงานมาตรฐาน (จันทร์–ศุกร์)</h3>
        <button class="btn secondary small" id="addWeekdayBlockBtn">+ เพิ่มช่วงเวลา</button>
      </div>
      ${weekdayBlocks.map((b) => `
        <div class="list-item">
          <span class="pill neutral" style="min-width:94px;justify-content:center">${esc(b.startTime)}–${esc(b.endTime)}</span>
          <div class="list-item-body">
            <div class="list-item-title">${esc(b.title)}</div>
            <div class="list-item-meta">หมวด: ${esc(categoryLabel(b.category))}</div>
          </div>
          <div style="display:flex;gap:6px">
            <button class="btn outline small" data-edit-tpl="${esc(b.id)}">แก้ไข</button>
            <button class="btn danger small" data-del-tpl="${esc(b.id)}">ลบ</button>
          </div>
        </div>
      `).join('')}
    </div>

    <div class="card">
      <h3>แผนกิจกรรมช่วงเย็นและสุดสัปดาห์ (จันทร์–อาทิตย์)</h3>
      ${eveningBlocks.map((e) => `
        <div class="list-item">
          <span class="pill gold" style="min-width:86px;justify-content:center">${esc(e.dayLabel)}</span>
          <div class="list-item-body">
            <div class="list-item-title">${esc(e.startTime)}–${esc(e.endTime)} · ${esc(e.title)}</div>
            <div class="list-item-meta">${esc(e.notes || '')}</div>
          </div>
          <button class="btn outline small" data-edit-tpl="${esc(e.id)}">แก้ไข</button>
        </div>
      `).join('')}
    </div>
  `;

  sub.querySelector('#addWeekdayBlockBtn')?.addEventListener('click', () => {
    openTemplateModal(ctx, {
      id: uid('sch'),
      templateType: 'weekday',
      startTime: '19:15',
      endTime: '20:00',
      title: '',
      category: 'personal',
      isNew: true
    });
  });

  sub.querySelectorAll('[data-edit-tpl]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const tpl = await ctx.db.get('schedule_templates', btn.dataset.editTpl);
      if (tpl) openTemplateModal(ctx, tpl);
    });
  });

  sub.querySelectorAll('[data-del-tpl]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await ctx.db.delete('schedule_templates', btn.dataset.delTpl);
      ctx.toast('ลบช่วงเวลากิจวัตรแล้ว');
      renderMyLifeModule(ctx);
    });
  });
}

function renderTasksSubView(ctx, sub, tasks) {
  const filtered = tasks
    .filter((t) => state.taskFilter === 'all' || (state.taskFilter === 'open' ? !t.done : t.category === state.taskFilter))
    .sort((a, b) => Number(a.done) - Number(b.done) || String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999')));

  sub.innerHTML = `
    <div class="card">
      <h3>เพิ่มรายการงาน / สิ่งที่ต้องทำ (Task Checklist)</h3>
      <div class="grid-2 grid-2-mobile-stack">
        <div class="form-group">
          <label class="form-label">ชื่องาน / กิจกรรม</label>
          <input class="input" id="newTaskTitle" placeholder="เช่น จองร้านดินเนอร์วันอังคาร, ตอบอีเมลพาร์ทเนอร์">
        </div>
        <div class="form-group">
          <label class="form-label">หมวดหมู่</label>
          <select class="input" id="newTaskCategory">
            ${EVENT_CATEGORIES.map((c) => `<option value="${esc(c.value)}">${esc(c.label)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">กำหนดเสร็จ (ไม่บังคับ)</label>
          <input type="date" class="input" id="newTaskDue" value="${esc(toISODate())}">
        </div>
        <div class="form-group">
          <label class="form-label">ความสำคัญ</label>
          <select class="input" id="newTaskPriority">
            <option value="high">สูง (High)</option>
            <option value="normal" selected>ปกติ (Normal)</option>
            <option value="low">ทั่วไป (Low)</option>
          </select>
        </div>
      </div>
      <div class="actions-row">
        <button class="btn" id="saveNewTaskBtn">+ เพิ่มเข้าเช็กลิสต์</button>
      </div>
    </div>

    <div class="chip-scroll">
      <button class="filter-chip ${state.taskFilter === 'all' ? 'active' : ''}" data-tf="all">ทั้งหมด (${tasks.length})</button>
      <button class="filter-chip ${state.taskFilter === 'open' ? 'active' : ''}" data-tf="open">ยังไม่เสร็จ (${tasks.filter((t) => !t.done).length})</button>
      <button class="filter-chip ${state.taskFilter === 'partner' ? 'active' : ''}" data-tf="partner">คนรัก</button>
      <button class="filter-chip ${state.taskFilter === 'work' ? 'active' : ''}" data-tf="work">งานหลัก</button>
      <button class="filter-chip ${state.taskFilter === 'email' ? 'active' : ''}" data-tf="email">อีเมล</button>
      <button class="filter-chip ${state.taskFilter === 'hobby' ? 'active' : ''}" data-tf="hobby">งานอดิเรก</button>
    </div>

    <div class="card">
      ${filtered.length === 0 ? `<div class="empty-state">ไม่มีรายการงานในหมวดนี้</div>` : filtered.map((t) => `
        <div class="list-item">
          <input type="checkbox" class="checkbox" data-toggle-task="${esc(t.id)}" ${t.done ? 'checked' : ''}>
          <div class="list-item-body">
            <div class="list-item-title ${t.done ? 'done' : ''}">${esc(t.title)}</div>
            <div class="list-item-meta">${esc(categoryLabel(t.category))} ${t.dueDate ? '· กำหนด ' + esc(t.dueDate) : ''}</div>
          </div>
          <span class="pill ${t.priority === 'high' ? 'red' : 'neutral'}">${t.priority === 'high' ? 'สำคัญ' : 'ปกติ'}</span>
          <button class="btn danger small" data-del-task="${esc(t.id)}">ลบ</button>
        </div>
      `).join('')}
    </div>
  `;

  sub.querySelectorAll('[data-tf]').forEach((b) => {
    b.addEventListener('click', () => {
      state.taskFilter = b.dataset.tf;
      renderMyLifeModule(ctx);
    });
  });

  sub.querySelector('#saveNewTaskBtn')?.addEventListener('click', async () => {
    const title = sanitizeText(sub.querySelector('#newTaskTitle').value, 200);
    if (!title) {
      ctx.toast('กรุณากรอกชื่องาน');
      return;
    }
    await ctx.db.put('tasks', {
      id: uid('task'),
      title,
      category: sub.querySelector('#newTaskCategory').value,
      dueDate: sub.querySelector('#newTaskDue').value || '',
      priority: sub.querySelector('#newTaskPriority').value,
      done: false,
      createdAt: new Date().toISOString()
    });
    ctx.toast('เพิ่มงานในเช็กลิสต์แล้ว');
    renderMyLifeModule(ctx);
  });

  sub.querySelectorAll('[data-toggle-task]').forEach((cb) => {
    cb.addEventListener('change', async () => {
      const item = await ctx.db.get('tasks', cb.dataset.toggleTask);
      if (item) {
        item.done = cb.checked;
        await ctx.db.put('tasks', item);
        renderMyLifeModule(ctx);
      }
    });
  });

  sub.querySelectorAll('[data-del-task]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await ctx.db.delete('tasks', btn.dataset.delTask);
      ctx.toast('ลบรายการงานแล้ว');
      renderMyLifeModule(ctx);
    });
  });
}

function renderVacationSubView(ctx, sub, vacations) {
  const sorted = vacations.slice().sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
  sub.innerHTML = `
    <div class="card">
      <h3>วางแผนท่องเที่ยวและวันพักผ่อน (Vacation Planning)</h3>
      <p class="muted" style="margin-top:0">สอดคล้องกับลำดับความสำคัญอันดับ 1–2: ใช้เวลากับคนรัก และท่องเที่ยวพักผ่อน</p>
      <div class="grid-2 grid-2-mobile-stack">
        <div class="form-group">
          <label class="form-label">จุดหมาย / ชื่อทริป</label>
          <input class="input" id="vacTitle" placeholder="เช่น พักผ่อนหัวหินสุดสัปดาห์กับคนรัก">
        </div>
        <div class="form-group">
          <label class="form-label">ผู้ร่วมทริป</label>
          <input class="input" id="vacCompanion" placeholder="เช่น คนรัก, ครอบครัว, กลุ่มเพื่อน">
        </div>
      </div>
      <div class="grid-3">
        <div class="form-group">
          <label class="form-label">วันเดินทางไป</label>
          <input type="date" class="input" id="vacStart" value="${esc(addDays(toISODate(), 14))}">
        </div>
        <div class="form-group">
          <label class="form-label">วันเดินทางกลับ</label>
          <input type="date" class="input" id="vacEnd" value="${esc(addDays(toISODate(), 16))}">
        </div>
        <div class="form-group">
          <label class="form-label">งบประมาณโดยประมาณ (บาท)</label>
          <input type="number" class="input" id="vacBudget" min="0" placeholder="15000">
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">บันทึกการเตรียมตัว / ที่พัก / มอบหมายงาน ATL ช่วงไม่อยู่</label>
        <textarea class="input" id="vacNotes" placeholder="เช่น จองโรงแรมริมทะเล, มอบหมาย Manager ดูแลเคสด่วนช่วงหยุด"></textarea>
      </div>
      <div class="actions-row">
        <button class="btn" id="saveVacationBtn">+ บันทึกทริปและซิงก์ลงปฏิทิน</button>
      </div>
    </div>

    <div class="card">
      <h3>ทริปที่วางแผนไว้ (${sorted.length})</h3>
      ${sorted.length === 0 ? `<div class="empty-state">ยังไม่มีแผนทริปพักผ่อน ลองวางแผนทริปสั้นๆ เพื่อให้รางวัลตัวเองและคนรัก</div>` : sorted.map((v) => `
        <div class="list-item">
          <div class="list-item-body">
            <div class="list-item-title">✈️ ${esc(v.title)}</div>
            <div class="list-item-meta">${esc(v.startDate)} ถึง ${esc(v.endDate)} · ผู้ร่วมทริป: ${esc(v.companion || '-')} ${v.budgetThb ? `· งบ ~${Number(v.budgetThb).toLocaleString()} บาท` : ''}</div>
            ${v.notes ? `<div class="smallprint" style="margin-top:3px">${esc(v.notes)}</div>` : ''}
          </div>
          <button class="btn danger small" data-del-vac="${esc(v.id)}">ลบ</button>
        </div>
      `).join('')}
    </div>
  `;

  sub.querySelector('#saveVacationBtn')?.addEventListener('click', async () => {
    const title = sanitizeText(sub.querySelector('#vacTitle').value, 200);
    const startDate = sub.querySelector('#vacStart').value;
    const endDate = sub.querySelector('#vacEnd').value || startDate;
    if (!title || !startDate) {
      ctx.toast('กรุณาระบุชื่อทริปและวันเดินทาง');
      return;
    }
    if (endDate < startDate) {
      ctx.toast('วันเดินทางกลับต้องไม่ก่อนวันเดินทางไป');
      return;
    }
    const vacId = uid('vac');
    const calEventId = `cal_${vacId}`;
    const companion = sanitizeText(sub.querySelector('#vacCompanion').value, 120);
    const notes = sanitizeText(sub.querySelector('#vacNotes').value, 500);
    const budgetThb = sub.querySelector('#vacBudget').value ? Number(sub.querySelector('#vacBudget').value) : null;

    await ctx.db.put('vacations', {
      id: vacId,
      calEventId,
      title,
      companion,
      startDate,
      endDate,
      budgetThb,
      notes
    });

    await ctx.db.put('calendar_events', {
      id: calEventId,
      title: `✈️ ทริป: ${title}`,
      date: startDate,
      endDate,
      startTime: '08:00',
      endTime: '20:00',
      location: companion ? `กับ ${companion}` : '',
      category: 'vacation',
      recurrence: 'none',
      reminder: true,
      notes
    });

    ctx.toast('บันทึกทริปและซิงก์ลง Local Calendar เรียบร้อย');
    renderMyLifeModule(ctx);
  });

  sub.querySelectorAll('[data-del-vac]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const vac = await ctx.db.get('vacations', btn.dataset.delVac);
      if (vac?.calEventId) {
        await ctx.db.delete('calendar_events', vac.calEventId);
      }
      await ctx.db.delete('vacations', btn.dataset.delVac);
      ctx.toast('ลบแผนทริปแล้ว');
      renderMyLifeModule(ctx);
    });
  });
}

function renderScorecardSubView(ctx, sub, scorecardState, events, workouts, healthMetrics) {
  const weekStart = startOfWeekMonday(toISODate());
  const weekDates = getWeekDates(weekStart);
  const healthSummary = calculateWeeklyHealthSummary(workouts, healthMetrics, toISODate());

  let partnerEventsCount = 0;
  let socialEventsCount = 0;
  for (const d of weekDates) {
    const dayEvs = getEventsForDate(events, d);
    partnerEventsCount += dayEvs.filter((e) => e.category === 'partner').length;
    socialEventsCount += dayEvs.filter((e) => e.category === 'social').length;
  }

  const autoSuggestions = {
    sc_partner: partnerEventsCount,
    sc_exercise: healthSummary.completedWorkouts,
    sc_steps: healthSummary.daysMetSteps,
    sc_social: socialEventsCount
  };

  const targets = scorecardState?.targets || [];
  const savedForWeek = (scorecardState?.weeklyScores || {})[weekStart] || {};

  let totalPct = 0;
  const rows = targets.map((t) => {
    const val = savedForWeek[t.id] !== undefined && savedForWeek[t.id] !== ''
      ? Number(savedForWeek[t.id])
      : (autoSuggestions[t.id] ?? 0);
    const pct = Math.min(100, Math.round((val / Math.max(1, t.target)) * 100));
    totalPct += pct;
    return { ...t, currentVal: val, pct };
  });

  const overallScore = targets.length ? Math.round(totalPct / targets.length) : 0;

  sub.innerHTML = `
    <div class="card card-mint">
      <div class="row-wrap">
        <div>
          <div class="eyebrow">WEEKLY LIFE SCORECARD · สัปดาห์เริ่ม ${esc(weekStart)}</div>
          <h3 style="font-size:20px;margin:4px 0">คะแนนสมดุลชีวิตสัปดาห์นี้: ${overallScore}%</h3>
          <div class="muted">ซิงก์ค่าอัตโนมัติจากการออกกำลังกาย จำนวนก้าว และนัดหมายในปฏิทิน (ปรับแก้ตัวเลขได้โดยตรง)</div>
        </div>
        <span class="pill" style="font-size:14px;padding:7px 14px">${overallScore >= 80 ? 'สมดุลดีเยี่ยม' : overallScore >= 50 ? 'กำลังพัฒนา' : 'ควรเติมเวลาให้ตัวเอง'}</span>
      </div>
    </div>

    <div class="card">
      ${rows.map((r) => `
        <div class="list-item" style="align-items:center">
          <div class="list-item-body">
            <div class="list-item-title">${esc(r.title)}</div>
            <div class="list-item-meta">เป้าหมาย ${r.target} ${esc(r.unit)} · ทำได้ ${r.currentVal} (${r.pct}%)</div>
            <div class="progress-track"><div class="progress-fill ${r.pct < 50 ? 'warn' : ''}" style="width:${r.pct}%"></div></div>
          </div>
          <input
            type="number"
            min="0"
            max="30"
            step="0.5"
            class="input"
            style="width:84px;text-align:center"
            aria-label="${esc(r.title)}"
            data-score-id="${esc(r.id)}"
            value="${esc(r.currentVal)}"
          >
        </div>
      `).join('')}
    </div>
  `;

  sub.querySelectorAll('[data-score-id]').forEach((inp) => {
    inp.addEventListener('change', async () => {
      const latest = (await ctx.db.get('meta', 'scorecard_state')) || { id: 'scorecard_state', targets, weeklyScores: {} };
      if (!latest.weeklyScores) latest.weeklyScores = {};
      if (!latest.weeklyScores[weekStart]) latest.weeklyScores[weekStart] = {};
      latest.weeklyScores[weekStart][inp.dataset.scoreId] = Number(inp.value) || 0;
      await ctx.db.put('meta', latest);
      ctx.toast('อัปเดต Weekly Scorecard แล้ว');
      renderMyLifeModule(ctx);
    });
  });
}

export function openCalendarEventModal(ctx, initial = {}) {
  const isEdit = Boolean(initial.id && initial.title);
  const html = `
    <div class="row" style="margin-bottom:10px">
      <h3 style="margin:0">${isEdit ? 'แก้ไขนัดหมายในปฏิทิน' : 'เพิ่มนัดหมายลง Local Calendar'}</h3>
      <button class="btn outline small" id="closeEvModal">✕</button>
    </div>
    <div class="form-group">
      <label class="form-label">ชื่อกิจกรรม / นัดหมาย *</label>
      <input class="input" id="evTitle" value="${esc(initial.title || '')}" placeholder="เช่น Date Night ร้านอาหาร Rooftop, ประชุมทีม ATL">
    </div>
    <div class="grid-2">
      <div class="form-group">
        <label class="form-label">หมวดหมู่</label>
        <select class="input" id="evCategory">
          ${EVENT_CATEGORIES.map((c) => `<option value="${esc(c.value)}" ${initial.category === c.value ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">การเกิดซ้ำ (Recurrence)</label>
        <select class="input" id="evRecurrence">
          ${RECURRENCE_OPTIONS.map((r) => `<option value="${esc(r.value)}" ${(initial.recurrence || 'none') === r.value ? 'selected' : ''}>${esc(r.label)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="grid-3">
      <div class="form-group">
        <label class="form-label">วันที่เริ่มต้น *</label>
        <input type="date" class="input" id="evDate" value="${esc(initial.date || toISODate())}">
      </div>
      <div class="form-group">
        <label class="form-label">เวลาเริ่ม</label>
        <input type="time" class="input" id="evStart" value="${esc(initial.startTime || '19:00')}">
      </div>
      <div class="form-group">
        <label class="form-label">เวลาสิ้นสุด</label>
        <input type="time" class="input" id="evEnd" value="${esc(initial.endTime || '20:30')}">
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">สถานที่</label>
      <input class="input" id="evLocation" value="${esc(initial.location || '')}" placeholder="เช่น อโศก, สำโรง, สุขุมวิท, ฟิตเนสคอนโด">
    </div>
    <div class="form-group">
      <label class="form-label">รายละเอียด / ลิงก์อ้างอิง</label>
      <textarea class="input" id="evNotes" placeholder="หมายเหตุเพิ่มเติม">${esc(initial.notes || '')}</textarea>
    </div>
    <label style="display:flex;align-items:center;gap:8px;margin-top:10px;font-size:13px;cursor:pointer">
      <input type="checkbox" id="evReminder" ${initial.reminder !== false ? 'checked' : ''}>
      เปิดแจ้งเตือนก่อนถึงเวลานัดหมาย
    </label>
    <div class="actions-row" style="margin-top:14px;justify-content:flex-end">
      <button class="btn outline" id="cancelEvBtn">ยกเลิก</button>
      <button class="btn" id="saveEvBtn">บันทึกนัดหมาย</button>
    </div>
  `;

  ctx.openModal(html, (modalEl) => {
    modalEl.querySelector('#closeEvModal')?.addEventListener('click', ctx.closeModal);
    modalEl.querySelector('#cancelEvBtn')?.addEventListener('click', ctx.closeModal);
    modalEl.querySelector('#saveEvBtn')?.addEventListener('click', async () => {
      const title = sanitizeText(modalEl.querySelector('#evTitle').value, 200);
      const date = modalEl.querySelector('#evDate').value;
      if (!title || !date) {
        ctx.toast('กรุณาระบุชื่อนัดหมายและวันที่');
        return;
      }
      const record = {
        id: initial.id || uid('ev'),
        title,
        category: modalEl.querySelector('#evCategory').value,
        recurrence: modalEl.querySelector('#evRecurrence').value,
        date,
        endDate: initial.endDate || '',
        startTime: modalEl.querySelector('#evStart').value || '',
        endTime: modalEl.querySelector('#evEnd').value || '',
        location: sanitizeText(modalEl.querySelector('#evLocation').value, 200),
        notes: sanitizeText(modalEl.querySelector('#evNotes').value, 600),
        reminder: modalEl.querySelector('#evReminder').checked,
        updatedAt: new Date().toISOString()
      };
      await ctx.db.put('calendar_events', record);
      ctx.closeModal();
      ctx.toast('บันทึกนัดหมายลงปฏิทินแล้ว');
      ctx.refreshCurrentTab();
    });
  });
}

function openTemplateModal(ctx, tpl) {
  const isEvening = tpl.templateType === 'evening';
  const html = `
    <div class="row" style="margin-bottom:10px">
      <h3 style="margin:0">${tpl.isNew ? 'เพิ่มช่วงเวลากิจวัตร' : `แก้ไขตาราง${isEvening ? 'กิจกรรม ' + (tpl.dayLabel || '') : 'วันทำงาน'}`}</h3>
      <button class="btn outline small" id="closeTplModal">✕</button>
    </div>
    <div class="form-group">
      <label class="form-label">กิจกรรม *</label>
      <input class="input" id="tplTitle" value="${esc(tpl.title || '')}" placeholder="เช่น CEO Focus Time, Strength Training">
    </div>
    <div class="grid-2">
      <div class="form-group">
        <label class="form-label">เวลาเริ่ม</label>
        <input type="time" class="input" id="tplStart" value="${esc(tpl.startTime || '09:00')}">
      </div>
      <div class="form-group">
        <label class="form-label">เวลาสิ้นสุด</label>
        <input type="time" class="input" id="tplEnd" value="${esc(tpl.endTime || '10:00')}">
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">หมวดหมู่</label>
      <select class="input" id="tplCategory">
        ${EVENT_CATEGORIES.map((c) => `<option value="${esc(c.value)}" ${tpl.category === c.value ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
      </select>
    </div>
    ${isEvening ? `
      <div class="form-group">
        <label class="form-label">รายละเอียดเพิ่มเติม</label>
        <input class="input" id="tplNotes" value="${esc(tpl.notes || '')}">
      </div>
    ` : ''}
    <div class="actions-row" style="margin-top:14px;justify-content:flex-end">
      <button class="btn outline" id="cancelTplBtn">ยกเลิก</button>
      <button class="btn" id="saveTplBtn">บันทึกตาราง</button>
    </div>
  `;

  ctx.openModal(html, (modalEl) => {
    modalEl.querySelector('#closeTplModal')?.addEventListener('click', ctx.closeModal);
    modalEl.querySelector('#cancelTplBtn')?.addEventListener('click', ctx.closeModal);
    modalEl.querySelector('#saveTplBtn')?.addEventListener('click', async () => {
      const title = sanitizeText(modalEl.querySelector('#tplTitle').value, 200);
      if (!title) {
        ctx.toast('กรุณาระบุชื่อกิจกรรม');
        return;
      }
      const updated = {
        ...tpl,
        title,
        startTime: modalEl.querySelector('#tplStart').value || '09:00',
        endTime: modalEl.querySelector('#tplEnd').value || '10:00',
        category: modalEl.querySelector('#tplCategory').value
      };
      delete updated.isNew;
      if (isEvening && modalEl.querySelector('#tplNotes')) {
        updated.notes = sanitizeText(modalEl.querySelector('#tplNotes').value, 300);
      }
      await ctx.db.put('schedule_templates', updated);
      ctx.closeModal();
      ctx.toast('บันทึกตารางกิจวัตรแล้ว');
      renderMyLifeModule(ctx);
    });
  });
}
