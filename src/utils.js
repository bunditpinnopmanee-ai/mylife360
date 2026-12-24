/**
 * MyLife 360 — Core Utilities, Validation, Recurring Calendar Engine, Geo & KPI Math
 * Pure functions designed for deterministic unit testing in both Node.js and Chromium.
 */

import { BTS_MRT_STATIONS } from './config.js';

export function uid(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

export function sanitizeText(value, maxLen = 500) {
  return String(value ?? '').trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, maxLen);
}

export function clampNumber(value, min, max, fallback = null) {
  if (value === '' || value === null || value === undefined) return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function toISODate(dateInput = new Date()) {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    return dateInput;
  }
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(isoDate) {
  const [y, m, d] = String(isoDate).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(isoDate, days) {
  const d = parseLocalDate(isoDate);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function startOfWeekMonday(isoDate) {
  const d = parseLocalDate(isoDate);
  const dow = d.getDay(); // 0=Sun..6=Sat
  const diff = dow === 0 ? -6 : 1 - dow;
  d.setDate(d.getDate() + diff);
  return toISODate(d);
}

export function getWeekDates(isoDate) {
  const monday = startOfWeekMonday(isoDate);
  return Array.from({ length: 7 }, (_, idx) => addDays(monday, idx));
}

export function getMonthGridDates(year, monthZeroIndexed) {
  const firstOfMonth = new Date(year, monthZeroIndexed, 1);
  const firstIso = toISODate(firstOfMonth);
  const gridStart = startOfWeekMonday(firstIso);
  return Array.from({ length: 42 }, (_, idx) => {
    const date = addDays(gridStart, idx);
    const parsed = parseLocalDate(date);
    return {
      date,
      dayNumber: parsed.getDate(),
      inCurrentMonth: parsed.getMonth() === monthZeroIndexed
    };
  });
}

export function formatThaiDate(isoDate, options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) {
  try {
    const d = parseLocalDate(isoDate);
    return d.toLocaleDateString('th-TH', options);
  } catch {
    return isoDate;
  }
}

export function formatThaiDateTime(isoString) {
  if (!isoString) return 'ไม่ระบุเวลา';
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return String(isoString);
    return d.toLocaleString('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return String(isoString);
  }
}

/**
 * Expands calendar events (including recurring rules) onto a target ISO date (YYYY-MM-DD).
 * Supported recurrence values:
 * - 'none' (single date or startDate..endDate span)
 * - 'daily'
 * - 'weekdays' (Mon-Fri)
 * - 'weekly' (matches day of week of event.date or event.recurrenceDays array [0..6])
 * - 'monthly' (matches day-of-month)
 */
export function doesEventOccurOnDate(event, targetIsoDate) {
  if (!event || !event.date || !targetIsoDate) return false;
  if (targetIsoDate < event.date) return false;
  if (event.untilDate && targetIsoDate > event.untilDate) return false;

  const recurrence = event.recurrence || 'none';
  if (recurrence === 'none') {
    if (event.endDate && event.endDate >= event.date) {
      return targetIsoDate >= event.date && targetIsoDate <= event.endDate;
    }
    return event.date === targetIsoDate;
  }

  const target = parseLocalDate(targetIsoDate);
  const dow = target.getDay();

  if (recurrence === 'daily') return true;
  if (recurrence === 'weekdays') return dow >= 1 && dow <= 5;
  if (recurrence === 'weekly') {
    if (Array.isArray(event.recurrenceDays) && event.recurrenceDays.length > 0) {
      return event.recurrenceDays.includes(dow);
    }
    const originDow = parseLocalDate(event.date).getDay();
    return dow === originDow;
  }
  if (recurrence === 'monthly') {
    const originDom = parseLocalDate(event.date).getDate();
    return target.getDate() === originDom;
  }
  return false;
}

export function getEventsForDate(events, targetIsoDate) {
  return (events || [])
    .filter((ev) => doesEventOccurOnDate(ev, targetIsoDate))
    .sort((a, b) => String(a.startTime || '99:99').localeCompare(String(b.startTime || '99:99')));
}

/**
 * Haversine distance in kilometers between two coordinates.
 */
export function haversineKm(lat1, lng1, lat2, lng2) {
  if ([lat1, lng1, lat2, lng2].some((v) => typeof v !== 'number' || !Number.isFinite(v))) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function resolveTransitAccessibility(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return {
      nearestStation: 'ตรวจสอบเส้นทาง BTS/MRT จากแผนที่',
      distanceKm: null,
      transitBadge: 'แท็กซี่ / รถส่วนตัว',
      taxiNote: 'เรียกแท็กซี่ / Grab ได้สะดวก'
    };
  }
  let best = null;
  for (const st of BTS_MRT_STATIONS) {
    const d = haversineKm(lat, lng, st.lat, st.lng);
    if (d !== null && (!best || d < best.distanceKm)) {
      best = { nearestStation: st.name, distanceKm: d };
    }
  }
  if (!best) {
    return {
      nearestStation: 'ไม่พบข้อมูลสถานีใกล้เคียง',
      distanceKm: null,
      transitBadge: 'แท็กซี่สะดวก',
      taxiNote: 'เดินทางด้วยแท็กซี่สะดวก'
    };
  }
  const km = Number(best.distanceKm.toFixed(2));
  let transitBadge = '';
  let taxiNote = '';
  if (km <= 0.65) {
    transitBadge = `เดินจาก ${best.nearestStation} (~${Math.max(2, Math.round(km * 12))} นาที)`;
    taxiNote = 'ติดแนวรถไฟฟ้า เดินเท้าสะดวก หรือเรียกแท็กซี่หน้าอาคาร';
  } else if (km <= 2.2) {
    transitBadge = `ใกล้ ${best.nearestStation} (${km} กม.)`;
    taxiNote = `ต่อแท็กซี่ / วินมอเตอร์ไซค์จาก ${best.nearestStation} ประมาณ 5–10 นาที`;
  } else {
    transitBadge = `ห่าง ${best.nearestStation} ${km} กม.`;
    taxiNote = 'แนะนำเดินทางด้วยแท็กซี่ / Grab หรือรถยนต์ส่วนตัว';
  }
  return {
    nearestStation: best.nearestStation,
    distanceKm: km,
    transitBadge,
    taxiNote
  };
}

/**
 * Health Weekly Summary Calculator
 * Computes total aerobic minutes, strength training days, average steps, and average sleep
 * over a 7-day window.
 */
export function calculateWeeklyHealthSummary(workouts = [], healthMetrics = [], referenceIsoDate = toISODate()) {
  const weekDates = new Set(getWeekDates(referenceIsoDate));
  let aerobicMinutes = 0;
  const strengthDates = new Set();
  let completedWorkouts = 0;

  for (const w of workouts) {
    if (!w || !weekDates.has(w.date) || w.completed === false) continue;
    completedWorkouts += 1;
    const mins = Number(w.durationMinutes) || 0;
    if (w.type === 'aerobic' || w.type === 'cardio' || w.type === 'mixed') {
      aerobicMinutes += mins;
    }
    if (w.type === 'strength' || w.type === 'mixed') {
      strengthDates.add(w.date);
    }
  }

  const weekMetrics = (healthMetrics || []).filter((m) => m && weekDates.has(m.date));
  const stepEntries = weekMetrics.filter((m) => Number(m.steps) > 0);
  const sleepEntries = weekMetrics.filter((m) => Number(m.sleepHours) > 0);
  const daysMetSteps = stepEntries.filter((m) => Number(m.steps) >= 8000).length;

  const avgSteps = stepEntries.length
    ? Math.round(stepEntries.reduce((sum, m) => sum + Number(m.steps), 0) / stepEntries.length)
    : 0;
  const avgSleep = sleepEntries.length
    ? Number((sleepEntries.reduce((sum, m) => sum + Number(m.sleepHours), 0) / sleepEntries.length).toFixed(1))
    : 0;

  return {
    aerobicMinutes,
    strengthDays: strengthDates.size,
    completedWorkouts,
    avgSteps,
    avgSleep,
    daysMetSteps
  };
}

/**
 * Business (ATL Recovery) Real-time KPI Calculator
 * Strictly derives metrics from actual user-recorded leads, tasks, financials, and weekly reviews.
 * Never fabricates numbers when no entries exist.
 */
export function calculateBusinessKpis({ leads = [], tasks = [], financials = [], reviews = [] } = {}) {
  const totalLeads = leads.length;
  const adminHandledLeads = leads.filter((l) => l.handledBy === 'admin' || l.handledBy === 'admin1' || l.handledBy === 'admin2').length;
  const ceoHandledLeads = leads.filter((l) => l.handledBy === 'ceo').length;

  const quotedLeads = leads.filter((l) =>
    ['quoted', 'approved', 'in_recovery', 'completed', 'lost'].includes(l.stage) || l.quoteSent
  );
  const followedUpQuotes = quotedLeads.filter((l) => l.followUpCompleted === true).length;
  const wonLeads = leads.filter((l) => ['approved', 'in_recovery', 'completed'].includes(l.stage));

  const openTasks = tasks.filter((t) => t.status !== 'done');
  const unassignedCriticalTasks = openTasks.filter(
    (t) => t.priority === 'critical' && (!t.assignee || t.assignee === 'unassigned')
  ).length;

  const adminPct = totalLeads > 0 ? Math.round((adminHandledLeads / totalLeads) * 100) : null;
  const ceoPct = totalLeads > 0 ? Math.round((ceoHandledLeads / totalLeads) * 100) : null;
  const quoteFollowUpPct = quotedLeads.length > 0 ? Math.round((followedUpQuotes / quotedLeads.length) * 100) : null;
  const conversionPct = quotedLeads.length > 0 ? Math.round((wonLeads.length / quotedLeads.length) * 100) : null;

  const totalRevenue = financials.reduce((s, f) => s + (Number(f.revenueThb) || 0), 0);
  const totalCases = financials.reduce((s, f) => s + (Number(f.casesCount) || 0), 0);
  const totalAdsSpend = financials.reduce((s, f) => s + (Number(f.googleAdsSpendThb) || 0), 0);
  const totalOtherCost = financials.reduce((s, f) => s + (Number(f.operatingCostThb) || 0), 0);
  const netProfit = totalRevenue - totalAdsSpend - totalOtherCost;
  const avgRevenuePerCase = totalCases > 0 ? Math.round(totalRevenue / totalCases) : null;
  const roas = totalAdsSpend > 0 ? Number((totalRevenue / totalAdsSpend).toFixed(2)) : null;

  const currentWeekMonday = startOfWeekMonday(toISODate());
  const weeklyReviewDone = reviews.some((r) => r.weekStart >= currentWeekMonday);

  return {
    hasLeadData: totalLeads > 0,
    hasFinancialData: financials.length > 0,
    totalLeads,
    adminPct,
    ceoPct,
    quoteFollowUpPct,
    conversionPct,
    unassignedCriticalTasks,
    openTasksCount: openTasks.length,
    totalRevenue,
    totalCases,
    totalAdsSpend,
    totalOtherCost,
    netProfit,
    avgRevenuePerCase,
    roas,
    weeklyReviewDone
  };
}
