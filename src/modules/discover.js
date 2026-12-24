/**
 * MyLife 360 — Module D: Discover UI (Bangkok & Greater Bangkok Lifestyle Discovery Platform)
 *
 * Covers D1 (11 Restaurant filters), D2 (14 Activity filters), D3 (Verified Event Venues),
 * D4 (Time filters), D5 (Location filters + GPS Near Me + BTS/MRT + Taxi + Map View),
 * D6 (Real Data Acquisition & Transparent Trending Engine with Verification Badges),
 * D7 (Favorites, Date-Night Plans, Group Outings, Family Activities, Add to Local Calendar, Share, Mark Completed).
 */

import {
  uid,
  esc,
  sanitizeText,
  toISODate,
  formatThaiDateTime
} from '../utils.js';
import {
  RESTAURANT_CATEGORIES,
  ACTIVITY_CATEGORIES,
  TIME_FILTERS,
  LOCATION_FILTERS,
  acquireDiscoverDataset,
  filterAndRankDiscoverItems
} from '../services/discover-engine.js';
import {
  requestCurrentGpsPosition,
  renderInteractiveBangkokMap,
  buildGoogleMapsDirectionUrl
} from '../services/map-service.js';
import { VERIFIED_BANGKOK_VENUES } from '../seed.js';

const state = {
  subTab: 'explore', // 'explore' | 'venues' | 'saved'
  categoryGroup: 'all', // 'all' | 'dining' | 'activities'
  category: 'all',
  venueId: 'all',
  timeFilter: 'all',
  locationFilter: 'all',
  searchQuery: '',
  showMap: true,
  userCoords: null,
  gpsStatusMsg: '',
  isFetchingLive: false,
  lastFetchReport: null,
  savedCollectionFilter: 'all'
};

const COLLECTION_TYPES = [
  { id: 'favorite', label: '★ รายการโปรด (Favorites)' },
  { id: 'date_night', label: '❤️ แผน Date Night กับคนรัก' },
  { id: 'group_outing', label: '🥂 นัดสังสรรค์กลุ่มเพื่อน (Group Outing)' },
  { id: 'family_activity', label: '👨‍👩‍👧 กิจกรรมครอบครัว (Family)' }
];

function verificationBadge(status) {
  if (status === 'verified_api') return { text: '✓ ยืนยันจาก API ทางการ', cls: '' };
  if (status === 'verified_osm') return { text: '✓ ข้อมูลพิกัดจริง OpenStreetMap', cls: 'blue' };
  if (status === 'verified_venue') return { text: '✓ สถานที่จัดงานทางการ (Official Venue)', cls: 'gold' };
  return { text: 'ข้อมูลภายนอก (โปรดตรวจสอบก่อนเดินทาง)', cls: 'neutral' };
}

export async function renderDiscoverModule(ctx) {
  const { db, container } = ctx;

  const [profile, savedDocs, dataset] = await Promise.all([
    db.get('meta', 'owner_profile'),
    db.getAll('discover_saved'),
    acquireDiscoverDataset(db, {
      forceLiveFetch: false,
      areaSlug: state.locationFilter,
      userCoords: state.userCoords
    })
  ]);

  const savedById = new Map();
  const favoriteCategories = new Set();
  for (const s of savedDocs) {
    savedById.set(`${s.itemId}::${s.collection}`, s);
    (s.categories || []).forEach((c) => favoriteCategories.add(c));
  }

  const referenceCoords = state.userCoords || profile?.workplaceCoords || { lat: 13.7367, lng: 100.5608 };

  const filteredItems = filterAndRankDiscoverItems(dataset.items, {
    query: state.searchQuery,
    category: state.category,
    venueId: state.venueId,
    timeFilter: state.timeFilter,
    locationFilter: state.locationFilter,
    referenceCoords,
    todayIso: toISODate(),
    favoriteCategories
  });

  container.innerHTML = `
    <div class="row-wrap" style="margin-bottom:6px">
      <div>
        <div class="eyebrow">MODULE D · BANGKOK & GREATER BANGKOK DISCOVERY</div>
        <h2 style="margin:2px 0 0">Discover · ร้านอาหาร คาเฟ่ อีเวนต์ และไลฟ์สไตล์</h2>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn secondary small" id="discNearMeBtn">📍 ใกล้ฉัน (GPS)</button>
        <button class="btn small" id="discFetchLiveBtn" ${state.isFetchingLive ? 'disabled' : ''}>
          ${state.isFetchingLive ? 'กำลังดึงข้อมูลสด...' : '↻ ดึงข้อมูลสดล่าสุด (Live Fetch)'}
        </button>
      </div>
    </div>

    <div class="subnav">
      <button class="subnav-btn ${state.subTab === 'explore' ? 'active' : ''}" data-dsub="explore">สำรวจร้าน & กิจกรรม (${filteredItems.length})</button>
      <button class="subnav-btn ${state.subTab === 'venues' ? 'active' : ''}" data-dsub="venues">สถานที่จัดงานหลักในกรุงเทพฯ (${VERIFIED_BANGKOK_VENUES.length})</button>
      <button class="subnav-btn ${state.subTab === 'saved' ? 'active' : ''}" data-dsub="saved">รายการโปรด & แผน Date Night (${savedDocs.length})</button>
    </div>

    <div id="discoverSubContent"></div>
  `;

  container.querySelectorAll('[data-dsub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.subTab = btn.dataset.dsub;
      renderDiscoverModule(ctx);
    });
  });

  container.querySelector('#discNearMeBtn')?.addEventListener('click', async () => {
    try {
      ctx.toast('กำลังขอสิทธิ์ตำแหน่ง GPS...');
      const coords = await requestCurrentGpsPosition();
      state.userCoords = coords;
      state.locationFilter = 'near_me';
      state.gpsStatusMsg = `ระบุตำแหน่ง GPS สำเร็จ (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)} ±${coords.accuracyMeters} ม.)`;
      ctx.toast('ค้นหาสถานที่ใกล้ตำแหน่งปัจจุบันแล้ว');
      renderDiscoverModule(ctx);
    } catch (err) {
      state.gpsStatusMsg = err.message;
      ctx.toast(err.message);
      renderDiscoverModule(ctx);
    }
  });

  container.querySelector('#discFetchLiveBtn')?.addEventListener('click', async () => {
    state.isFetchingLive = true;
    renderDiscoverModule(ctx);
    try {
      const areaToQuery = ['samrong', 'asoke', 'sukhumvit', 'bangna', 'srinakarin', 'bangkok', 'near_me'].includes(state.locationFilter)
        ? state.locationFilter
        : 'asoke';
      const liveRes = await acquireDiscoverDataset(ctx.db, {
        forceLiveFetch: true,
        areaSlug: areaToQuery,
        userCoords: state.userCoords
      });
      state.lastFetchReport = liveRes.statusReport;
      if (liveRes.statusReport.liveFetchedCount > 0) {
        ctx.toast(`ดึงข้อมูลสดสำเร็จ +${liveRes.statusReport.liveFetchedCount} สถานที่จริง`);
      } else if (liveRes.statusReport.errors.length > 0) {
        ctx.toast(`ไม่สามารถเชื่อมต่อแหล่งข้อมูลสด: ${liveRes.statusReport.errors[0]}`);
      } else {
        ctx.toast('ไม่พบข้อมูลใหม่เพิ่มเติมในย่านนี้');
      }
    } finally {
      state.isFetchingLive = false;
      renderDiscoverModule(ctx);
    }
  });

  const sub = container.querySelector('#discoverSubContent');
  if (state.subTab === 'explore') {
    renderExploreSub(ctx, sub, profile, dataset, filteredItems, savedDocs);
  } else if (state.subTab === 'venues') {
    renderVenuesDirectorySub(ctx, sub);
  } else {
    renderSavedPlansSub(ctx, sub, savedDocs);
  }
}

function renderExploreSub(ctx, sub, profile, dataset, filteredItems, savedDocs) {
  const activeCatOptions = state.categoryGroup === 'dining'
    ? RESTAURANT_CATEGORIES
    : state.categoryGroup === 'activities'
      ? ACTIVITY_CATEGORIES
      : [...RESTAURANT_CATEGORIES, ...ACTIVITY_CATEGORIES];

  const completedIds = new Set(savedDocs.filter((s) => s.completed).map((s) => s.itemId));
  const favoriteIds = new Set(savedDocs.filter((s) => s.collection === 'favorite').map((s) => s.itemId));

  sub.innerHTML = `
    <div class="notice info">
      <strong>นโยบายข้อมูลจริง (Zero Fabricated Events):</strong> แอปแสดงเฉพาะสถานที่จัดงานทางการและข้อมูลที่ดึงสดจาก API / OpenStreetMap พร้อมระบุแหล่งที่มาและเวลายืนยันล่าสุด หากต้องการข้อมูลอีเวนต์ขายบัตรหรือคะแนนรีวิว Google Places แบบสด สามารถตั้งค่า API Key เพิ่มเติมได้ในหน้าตั้งค่า
      ${state.gpsStatusMsg ? `<div style="margin-top:4px"><strong>สถานะ GPS:</strong> ${esc(state.gpsStatusMsg)}</div>` : ''}
      ${state.lastFetchReport?.errors?.length ? `<div style="margin-top:4px;color:var(--red)"><strong>แจ้งเตือนการเชื่อมต่อ API:</strong> ${esc(state.lastFetchReport.errors.join(' | '))}</div>` : ''}
    </div>

    <div class="card">
      <div class="grid-2 grid-2-mobile-stack">
        <div>
          <label class="form-label">ค้นหาชื่อร้าน คาเฟ่ กิจกรรม หรือสถานีรถไฟฟ้า</label>
          <input class="input" id="discSearchInput" value="${esc(state.searchQuery)}" placeholder="เช่น Rooftop, บุฟเฟต์, QSNCC, อโศก, สำโรง, คาเฟ่">
        </div>
        <div>
          <label class="form-label">กรองตามสถานที่จัดงานหลัก (Event Venues)</label>
          <select class="input" id="discVenueSelect">
            <option value="all">ทุกสถานที่ในกรุงเทพฯ และปริมณฑล</option>
            ${VERIFIED_BANGKOK_VENUES.map((v) => `<option value="${esc(v.id)}" ${state.venueId === v.id ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div style="margin-top:10px">
        <span class="eyebrow">ย่านและทำเล (Location Filters)</span>
        <div class="chip-scroll">
          ${LOCATION_FILTERS.map((loc) => `
            <button class="filter-chip ${state.locationFilter === loc.id ? 'active' : ''}" data-loc="${esc(loc.id)}">${esc(loc.label)}</button>
          `).join('')}
        </div>
      </div>

      <div style="margin-top:6px">
        <span class="eyebrow">ช่วงเวลา (Time & Trending Filters)</span>
        <div class="chip-scroll">
          ${TIME_FILTERS.map((tf) => `
            <button class="filter-chip ${state.timeFilter === tf.id ? 'active' : ''}" data-tf="${esc(tf.id)}">${esc(tf.label)}</button>
          `).join('')}
        </div>
      </div>

      <div style="margin-top:6px">
        <div class="row-wrap">
          <span class="eyebrow">หมวดร้านอาหาร (11 หมวด) & กิจกรรมไลฟ์สไตล์ (14 หมวด)</span>
          <div style="display:flex;gap:5px">
            <button class="btn ${state.categoryGroup === 'all' ? '' : 'outline'} small" data-cgroup="all">ทั้งหมด</button>
            <button class="btn ${state.categoryGroup === 'dining' ? '' : 'outline'} small" data-cgroup="dining">ร้านอาหาร & คาเฟ่</button>
            <button class="btn ${state.categoryGroup === 'activities' ? '' : 'outline'} small" data-cgroup="activities">กิจกรรม & อีเวนต์</button>
          </div>
        </div>
        <div class="chip-scroll" style="margin-top:4px">
          <button class="filter-chip ${state.category === 'all' ? 'active' : ''}" data-cat="all">ทุกหมวด</button>
          ${activeCatOptions.map((c) => `
            <button class="filter-chip ${state.category === c.id ? 'active' : ''}" data-cat="${esc(c.id)}">${esc(c.label)}</button>
          `).join('')}
        </div>
      </div>

      <div class="row-wrap" style="margin-top:8px">
        <span class="muted">พบข้อมูลที่ตรงเงื่อนไข ${filteredItems.length} รายการ (เรียงตามคะแนน Trending / ระยะทาง)</span>
        <div style="display:flex;gap:6px">
          <button class="btn outline small" id="toggleMapBtn">${state.showMap ? 'ซ่อนแผนที่' : 'แสดงแผนที่พิกัด'}</button>
          <button class="btn outline small" id="resetDiscFiltersBtn">ล้างตัวกรอง</button>
        </div>
      </div>
    </div>

    ${state.showMap ? `
      <div class="card" style="padding:10px">
        <div id="bangkokMapCanvas" class="map-container"></div>
      </div>
    ` : ''}

    ${filteredItems.length === 0 ? `
      <div class="card">
        <div class="empty-state">
          <strong style="display:block;font-size:15px;color:var(--ink);margin-bottom:6px">ไม่พบข้อมูลสดที่ยืนยันแล้วสำหรับตัวกรองนี้</strong>
          ระบบจะไม่สร้างชื่อร้าน วันจัดงาน หรืออีเวนต์จำลองขึ้นเอง<br>
          คุณสามารถกดปุ่ม <strong>"↻ ดึงข้อมูลสดล่าสุด (Live Fetch)"</strong> ด้านบนเพื่อดึงสถานที่จริงจาก OpenStreetMap / API ที่เชื่อมต่อไว้ หรือตรวจปฏิทินงานล่าสุดจากผู้จัดงานโดยตรง:
          <div class="actions-row" style="justify-content:center;margin-top:12px">
            <a class="btn secondary small" href="https://www.eventpop.me/" target="_blank" rel="noopener">Eventpop ↗</a>
            <a class="btn secondary small" href="https://www.ticketmelon.com/" target="_blank" rel="noopener">Ticketmelon ↗</a>
            <a class="btn secondary small" href="https://www.thaiticketmajor.com/" target="_blank" rel="noopener">ThaiTicketMajor ↗</a>
            <a class="btn secondary small" href="https://www.bacc.or.th/" target="_blank" rel="noopener">หอศิลป์ BACC ↗</a>
          </div>
        </div>
      </div>
    ` : `
      <div class="discover-grid">
        ${filteredItems.map((item) => {
          const badge = verificationBadge(item.verificationStatus);
          const isFav = favoriteIds.has(item.id);
          const isDone = completedIds.has(item.id);
          const mapUrl = buildGoogleMapsDirectionUrl(item.lat, item.lng, item.name);
          return `
            <article class="discover-card" id="disc_card_${esc(item.id)}">
              <div>
                <div class="row-wrap" style="margin-bottom:6px">
                  <span class="pill ${badge.cls}">${esc(badge.text)}</span>
                  <span class="pill neutral">Trending ${item.trendingScore}</span>
                </div>
                <h3 style="margin:4px 0">${esc(item.name)} ${isDone ? '<span class="pill">✓ ไปมาแล้ว</span>' : ''}</h3>
                <div class="muted" style="margin-bottom:6px">
                  📍 ${esc(item.areaLabel)}
                  ${item.distanceKm !== null ? ` · ห่าง <strong>${item.distanceKm} กม.</strong>` : ''}
                  ${item.rating !== null ? ` · ★ ${item.rating} (${item.ratingCount || 0})` : ''}
                </div>
                ${item.description ? `<p style="margin:0 0 8px;font-size:13px;color:var(--ink-soft)">${esc(item.description)}</p>` : ''}

                <div class="smallprint" style="background:var(--bg-elevated);padding:9px 10px;border-radius:10px;border:1px solid var(--line)">
                  <div><strong>เวลาเปิด / วันจัดงาน:</strong> ${esc(item.eventStartDate ? `${item.eventStartDate}${item.eventEndDate && item.eventEndDate !== item.eventStartDate ? ' ถึง ' + item.eventEndDate : ''}` : (item.openingHours || 'ตรวจสอบจากเว็บไซต์ทางการ'))}</div>
                  <div><strong>การเดินทาง BTS/MRT:</strong> ${esc(item.nearestTransit)}</div>
                  <div><strong>แท็กซี่ / รถยนต์:</strong> ${esc(item.taxiAccess)}</div>
                  <div><strong>ราคาประเมิน:</strong> ${esc(item.priceEstimate)}</div>
                  <div><strong>แหล่งที่มา:</strong> ${esc(item.source)} · ยืนยันล่าสุด ${esc(formatThaiDateTime(item.lastVerifiedAt))}</div>
                </div>

                <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:8px">
                  ${(item.categories || []).slice(0, 4).map((c) => `<span class="pill neutral" style="font-size:10px">${esc(c)}</span>`).join('')}
                </div>
              </div>

              <div>
                <div class="actions-row">
                  <button class="btn ${isFav ? '' : 'secondary'} small" data-fav-item="${esc(item.id)}">${isFav ? '★ บันทึกโปรดแล้ว' : '☆ บันทึกรายการโปรด'}</button>
                  <button class="btn secondary small" data-plan-item="${esc(item.id)}">+ จัดทริป / Date Night</button>
                  <button class="btn outline small" data-cal-item="${esc(item.id)}">+ ลงปฏิทิน</button>
                  <button class="btn outline small" data-done-item="${esc(item.id)}">${isDone ? '✓ ไปแล้ว' : 'ทำเครื่องหมายว่าไปแล้ว'}</button>
                </div>
                <div class="actions-row" style="margin-top:6px">
                  ${item.officialWebsite ? `<a class="btn outline small" href="${esc(item.officialWebsite)}" target="_blank" rel="noopener">เว็บไซต์ทางการ ↗</a>` : ''}
                  ${item.bookingUrl && item.bookingUrl !== item.officialWebsite ? `<a class="btn outline small" href="${esc(item.bookingUrl)}" target="_blank" rel="noopener">ปฏิทินงาน / จอง ↗</a>` : ''}
                  <a class="btn outline small" href="${esc(mapUrl)}" target="_blank" rel="noopener">แผนที่นำทาง ↗</a>
                  <button class="btn outline small" data-share-item="${esc(item.id)}">แชร์ลิงก์</button>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `}
  `;

  if (state.showMap) {
    renderInteractiveBangkokMap(sub.querySelector('#bangkokMapCanvas'), {
      items: filteredItems,
      userCoords: state.userCoords,
      homeCoords: profile?.homeCoords,
      officeCoords: profile?.workplaceCoords,
      onSelectItem: (item) => {
        const card = sub.querySelector(`#disc_card_${CSS.escape(item.id)}`);
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          card.style.boxShadow = '0 0 0 3px var(--green)';
          setTimeout(() => { card.style.boxShadow = ''; }, 1800);
        }
      }
    });
  }

  // Filter bindings
  const searchInput = sub.querySelector('#discSearchInput');
  searchInput?.addEventListener('change', () => {
    state.searchQuery = searchInput.value;
    renderDiscoverModule(ctx);
  });
  searchInput?.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') {
      state.searchQuery = searchInput.value;
      renderDiscoverModule(ctx);
    }
  });

  sub.querySelector('#discVenueSelect')?.addEventListener('change', (e) => {
    state.venueId = e.target.value;
    renderDiscoverModule(ctx);
  });

  sub.querySelectorAll('[data-loc]').forEach((b) => {
    b.addEventListener('click', async () => {
      if (b.dataset.loc === 'near_me' && !state.userCoords) {
        try {
          state.userCoords = await requestCurrentGpsPosition();
          state.gpsStatusMsg = `ระบุตำแหน่ง GPS สำเร็จ (${state.userCoords.lat.toFixed(4)}, ${state.userCoords.lng.toFixed(4)})`;
        } catch (err) {
          state.gpsStatusMsg = err.message;
          ctx.toast(err.message);
          return;
        }
      }
      state.locationFilter = b.dataset.loc;
      renderDiscoverModule(ctx);
    });
  });

  sub.querySelectorAll('[data-tf]').forEach((b) => {
    b.addEventListener('click', () => {
      state.timeFilter = b.dataset.tf;
      renderDiscoverModule(ctx);
    });
  });

  sub.querySelectorAll('[data-cgroup]').forEach((b) => {
    b.addEventListener('click', () => {
      state.categoryGroup = b.dataset.cgroup;
      state.category = 'all';
      renderDiscoverModule(ctx);
    });
  });

  sub.querySelectorAll('[data-cat]').forEach((b) => {
    b.addEventListener('click', () => {
      state.category = b.dataset.cat;
      renderDiscoverModule(ctx);
    });
  });

  sub.querySelector('#toggleMapBtn')?.addEventListener('click', () => {
    state.showMap = !state.showMap;
    renderDiscoverModule(ctx);
  });

  sub.querySelector('#resetDiscFiltersBtn')?.addEventListener('click', () => {
    state.categoryGroup = 'all';
    state.category = 'all';
    state.venueId = 'all';
    state.timeFilter = 'all';
    state.locationFilter = 'all';
    state.searchQuery = '';
    renderDiscoverModule(ctx);
  });

  // Personalization Actions (D7)
  const findItem = (id) => filteredItems.find((x) => x.id === id);

  sub.querySelectorAll('[data-fav-item]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const item = findItem(btn.dataset.favItem);
      if (!item) return;
      const favDocId = `sav_fav_${item.id}`;
      const existing = await ctx.db.get('discover_saved', favDocId);
      if (existing) {
        await ctx.db.delete('discover_saved', favDocId);
        ctx.toast('นำออกจากรายการโปรดแล้ว');
      } else {
        await ctx.db.put('discover_saved', {
          id: favDocId,
          itemId: item.id,
          name: item.name,
          areaLabel: item.areaLabel,
          officialWebsite: item.officialWebsite,
          categories: item.categories,
          collection: 'favorite',
          completed: false,
          savedAt: new Date().toISOString()
        });
        ctx.toast('บันทึกลงรายการโปรดแล้ว');
      }
      renderDiscoverModule(ctx);
    });
  });

  sub.querySelectorAll('[data-plan-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = findItem(btn.dataset.planItem);
      if (item) openCollectionPlanModal(ctx, item);
    });
  });

  sub.querySelectorAll('[data-cal-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = findItem(btn.dataset.calItem);
      if (!item) return;
      ctx.openEventModal({
        title: item.name,
        date: item.eventStartDate || toISODate(),
        startTime: '19:00',
        endTime: '21:00',
        location: item.areaLabel,
        category: 'discover',
        notes: `${item.officialWebsite || ''} · ${item.nearestTransit || ''}`
      });
    });
  });

  sub.querySelectorAll('[data-done-item]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const item = findItem(btn.dataset.doneItem);
      if (!item) return;
      const doneId = `sav_done_${item.id}`;
      const existing = await ctx.db.get('discover_saved', doneId);
      if (existing && existing.completed) {
        await ctx.db.delete('discover_saved', doneId);
        ctx.toast('ยกเลิกสถานะไปแล้ว');
      } else {
        await ctx.db.put('discover_saved', {
          id: doneId,
          itemId: item.id,
          name: item.name,
          areaLabel: item.areaLabel,
          officialWebsite: item.officialWebsite,
          categories: item.categories,
          collection: 'completed_log',
          completed: true,
          savedAt: new Date().toISOString()
        });
        ctx.toast('บันทึกว่าเคยไปกิจกรรม/ร้านนี้แล้ว');
      }
      renderDiscoverModule(ctx);
    });
  });

  sub.querySelectorAll('[data-share-item]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const item = findItem(btn.dataset.shareItem);
      if (!item) return;
      const url = item.officialWebsite || buildGoogleMapsDirectionUrl(item.lat, item.lng, item.name);
      const shareText = `${item.name} (${item.areaLabel}) — ${url}`;
      if (navigator.share) {
        try {
          await navigator.share({ title: item.name, text: `${item.name} · ${item.areaLabel}`, url });
          return;
        } catch {
          // Fallback to clipboard
        }
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
        ctx.toast('คัดลอกลิงก์กิจกรรมไปยังคลิปบอร์ดแล้ว');
      } else {
        ctx.toast(shareText);
      }
    });
  });
}

function renderVenuesDirectorySub(ctx, sub) {
  sub.innerHTML = `
    <div class="card">
      <h3>สถานที่จัดงานและแลนด์มาร์กสำคัญในกรุงเทพฯ และปริมณฑล (Event Venues)</h3>
      <p class="muted" style="margin-top:0">เลือก "กรองดูพื้นที่นี้" หรือเปิดปฏิทินอีเวนต์ทางการของแต่ละสถานที่โดยตรง</p>
      ${VERIFIED_BANGKOK_VENUES.map((v) => `
        <div class="list-item">
          <div class="list-item-body">
            <div class="list-item-title">${esc(v.name)} <span class="pill gold">${esc(v.areaLabel)}</span></div>
            <div class="list-item-meta">${esc(v.description)}</div>
            <div class="smallprint" style="margin-top:3px">เวลาทำการ: ${esc(v.openingHours)} · แหล่งที่มา: ${esc(v.source)}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:5px;align-items:flex-end">
            <a class="btn secondary small" href="${esc(v.eventsUrl || v.officialWebsite)}" target="_blank" rel="noopener">ปฏิทินงานล่าสุด ↗</a>
            <button class="btn outline small" data-filter-venue="${esc(v.id)}">ดูบนแผนที่ในแอป</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  sub.querySelectorAll('[data-filter-venue]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.venueId = btn.dataset.filterVenue;
      state.subTab = 'explore';
      renderDiscoverModule(ctx);
    });
  });
}

function renderSavedPlansSub(ctx, sub, savedDocs) {
  const filtered = savedDocs
    .filter((s) => state.savedCollectionFilter === 'all' || s.collection === state.savedCollectionFilter)
    .sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')));

  sub.innerHTML = `
    <div class="chip-scroll">
      <button class="filter-chip ${state.savedCollectionFilter === 'all' ? 'active' : ''}" data-scol="all">ทั้งหมด (${savedDocs.length})</button>
      ${COLLECTION_TYPES.map((c) => `
        <button class="filter-chip ${state.savedCollectionFilter === c.id ? 'active' : ''}" data-scol="${esc(c.id)}">${esc(c.label)}</button>
      `).join('')}
      <button class="filter-chip ${state.savedCollectionFilter === 'completed_log' ? 'active' : ''}" data-scol="completed_log">✓ ไปมาแล้ว</button>
    </div>

    <div class="card">
      <h3>รายการที่บันทึกไว้และแผนกิจกรรมส่วนตัว (${filtered.length})</h3>
      ${filtered.length === 0 ? `<div class="empty-state">ยังไม่มีรายการในหมวดนี้ เลือกบันทึกจากหน้าสำรวจร้าน & กิจกรรม</div>` : filtered.map((s) => {
        const colLabel = COLLECTION_TYPES.find((c) => c.id === s.collection)?.label || '✓ ไปมาแล้ว';
        return `
          <div class="list-item">
            <div class="list-item-body">
              <div class="list-item-title">${esc(s.name)} <span class="pill">${esc(colLabel)}</span></div>
              <div class="list-item-meta">${esc(s.areaLabel || '')} ${s.plannedDate ? '· นัดวันที่ ' + esc(s.plannedDate) : ''}</div>
              ${s.planNotes ? `<div class="smallprint">${esc(s.planNotes)}</div>` : ''}
            </div>
            <div style="display:flex;gap:6px">
              ${s.officialWebsite ? `<a class="btn outline small" href="${esc(s.officialWebsite)}" target="_blank" rel="noopener">เปิดลิงก์ ↗</a>` : ''}
              <button class="btn danger small" data-del-saved="${esc(s.id)}">ลบ</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  sub.querySelectorAll('[data-scol]').forEach((b) => {
    b.addEventListener('click', () => {
      state.savedCollectionFilter = b.dataset.scol;
      renderDiscoverModule(ctx);
    });
  });

  sub.querySelectorAll('[data-del-saved]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await ctx.db.delete('discover_saved', btn.dataset.delSaved);
      ctx.toast('ลบออกจากรายการบันทึกแล้ว');
      renderDiscoverModule(ctx);
    });
  });
}

function openCollectionPlanModal(ctx, item) {
  const html = `
    <div class="row" style="margin-bottom:10px">
      <h3 style="margin:0">จัดแผนกิจกรรม: ${esc(item.name)}</h3>
      <button class="btn outline small" id="closePlanModal">✕</button>
    </div>
    <div class="form-group">
      <label class="form-label">เลือกกลุ่มแผนกิจกรรม</label>
      <select class="input" id="planCollectionType">
        <option value="date_night">❤️ แผน Date Night กับคนรัก</option>
        <option value="group_outing">🥂 นัดสังสรรค์กลุ่มเพื่อน (Group Outing)</option>
        <option value="family_activity">👨‍👩‍👧 กิจกรรมครอบครัว (Family Activity)</option>
        <option value="favorite">★ รายการโปรด</option>
      </select>
    </div>
    <div class="grid-2">
      <div class="form-group">
        <label class="form-label">วันที่ตั้งใจจะไป</label>
        <input type="date" class="input" id="planDateInput" value="${esc(item.eventStartDate || toISODate())}">
      </div>
      <div class="form-group">
        <label class="form-label">เวลา</label>
        <input type="time" class="input" id="planTimeInput" value="19:00">
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">บันทึกเพิ่มเติม (เช่น จองโต๊ะริมหน้าต่าง, ชวนใครบ้าง)</label>
      <textarea class="input" id="planNotesInput" placeholder="รายละเอียดแผน"></textarea>
    </div>
    <label style="display:flex;align-items:center;gap:8px;margin-top:10px;font-size:13px;cursor:pointer">
      <input type="checkbox" id="planSyncCal" checked>
      เพิ่มลงใน Local Calendar อัตโนมัติด้วย
    </label>
    <div class="actions-row" style="margin-top:14px;justify-content:flex-end">
      <button class="btn outline" id="cancelPlanBtn">ยกเลิก</button>
      <button class="btn" id="savePlanBtn">บันทึกแผนกิจกรรม</button>
    </div>
  `;

  ctx.openModal(html, (modalEl) => {
    modalEl.querySelector('#closePlanModal')?.addEventListener('click', ctx.closeModal);
    modalEl.querySelector('#cancelPlanBtn')?.addEventListener('click', ctx.closeModal);
    modalEl.querySelector('#savePlanBtn')?.addEventListener('click', async () => {
      const collection = modalEl.querySelector('#planCollectionType').value;
      const plannedDate = modalEl.querySelector('#planDateInput').value || toISODate();
      const plannedTime = modalEl.querySelector('#planTimeInput').value || '19:00';
      const planNotes = sanitizeText(modalEl.querySelector('#planNotesInput').value, 400);

      await ctx.db.put('discover_saved', {
        id: uid('plan'),
        itemId: item.id,
        name: item.name,
        areaLabel: item.areaLabel,
        officialWebsite: item.officialWebsite,
        categories: item.categories,
        collection,
        plannedDate,
        planNotes,
        completed: false,
        savedAt: new Date().toISOString()
      });

      if (modalEl.querySelector('#planSyncCal').checked) {
        const calCat = collection === 'date_night' ? 'partner' : collection === 'group_outing' ? 'social' : 'discover';
        await ctx.db.put('calendar_events', {
          id: uid('ev'),
          title: item.name,
          date: plannedDate,
          startTime: plannedTime,
          endTime: '',
          location: item.areaLabel,
          category: calCat,
          recurrence: 'none',
          reminder: true,
          notes: `${planNotes} ${item.officialWebsite || ''}`.trim()
        });
      }

      ctx.closeModal();
      ctx.toast('บันทึกแผนกิจกรรมและซิงก์ลงปฏิทินเรียบร้อย');
      renderDiscoverModule(ctx);
    });
  });
}
