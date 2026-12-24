/**
 * MyLife 360 — Interactive Bangkok Map & GPS Location Service
 *
 * Renders an interactive SVG geographic map of Bangkok & Greater Bangkok
 * showing BTS/MRT corridors, Samrong Home, Asoke Office, user GPS pin, and filtered Discover items
 * (works 100% offline AND online without failing on missing API keys),
 * plus 1-tap launch into Google Maps / OpenStreetMap navigation.
 */

import { esc } from '../utils.js';

export async function requestCurrentGpsPosition() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('อุปกรณ์หรือเบราว์เซอร์นี้ไม่รองรับ GPS Geolocation');
  }
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracyMeters: Math.round(pos.coords.accuracy || 0)
      }),
      (err) => {
        if (err.code === 1) reject(new Error('ผู้ใช้ปฏิเสธสิทธิ์การเข้าถึงตำแหน่ง (GPS Permission Denied)'));
        else if (err.code === 2) reject(new Error('ไม่สามารถระบุสัญญาณตำแหน่ง GPS ได้ในขณะนี้'));
        else reject(new Error('หมดเวลารอสัญญาณ GPS'));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  });
}

/**
 * Renders an interactive vector geographic plot of Bangkok & Greater Bangkok
 * covering lat [13.62 .. 13.93], lng [100.48 .. 100.68].
 */
export function renderInteractiveBangkokMap(containerEl, { items = [], userCoords = null, homeCoords, officeCoords, onSelectItem } = {}) {
  if (!containerEl) return;

  const coordItems = items.filter((i) => typeof i.lat === 'number' && typeof i.lng === 'number');
  const minLat = 13.62;
  const maxLat = 13.93;
  const minLng = 100.48;
  const maxLng = 100.68;

  const width = 680;
  const height = 310;

  const project = (lat, lng) => {
    const clampedLat = Math.max(minLat, Math.min(maxLat, lat));
    const clampedLng = Math.max(minLng, Math.min(maxLng, lng));
    const x = 36 + ((clampedLng - minLng) / (maxLng - minLng)) * (width - 72);
    const y = height - 28 - ((clampedLat - minLat) / (maxLat - minLat)) * (height - 56);
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  };

  // Approximate BTS Sukhumvit Green Line polyline (Siam -> Asoke -> Bang Na -> Samrong)
  const btsLinePoints = [
    [13.7456, 100.5341],
    [13.7370, 100.5604],
    [13.7057, 100.6010],
    [13.6683, 100.6048],
    [13.6453, 100.5960]
  ].map(([la, ln]) => {
    const p = project(la, ln);
    return `${p.x},${p.y}`;
  }).join(' ');

  const homePt = homeCoords ? project(homeCoords.lat, homeCoords.lng) : null;
  const officePt = officeCoords ? project(officeCoords.lat, officeCoords.lng) : null;
  const userPt = userCoords ? project(userCoords.lat, userCoords.lng) : null;

  containerEl.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" style="width:100%;height:100%;display:block;background:linear-gradient(180deg,#e7f1ec 0%,#f2efe7 100%)">
      <!-- Grid lines -->
      <line x1="0" y1="${height / 2}" x2="${width}" y2="${height / 2}" stroke="#d6dfd9" stroke-dasharray="3 4" />
      <line x1="${width / 2}" y1="0" x2="${width / 2}" y2="${height}" stroke="#d6dfd9" stroke-dasharray="3 4" />

      <!-- BTS Sukhumvit Corridor -->
      <polyline fill="none" stroke="#68a389" stroke-width="3" stroke-linecap="round" points="${btsLinePoints}" opacity="0.65" />

      <!-- Home & Office Anchors -->
      ${homePt ? `
        <g>
          <circle cx="${homePt.x}" cy="${homePt.y}" r="6" fill="#9e7638" stroke="#fff" stroke-width="2" />
          <text x="${homePt.x + 8}" y="${homePt.y + 4}" font-size="10.5" fill="#5b441f" font-weight="700">บ้าน (สำโรง)</text>
        </g>
      ` : ''}
      ${officePt ? `
        <g>
          <circle cx="${officePt.x}" cy="${officePt.y}" r="6" fill="#255c7d" stroke="#fff" stroke-width="2" />
          <text x="${officePt.x + 8}" y="${officePt.y + 4}" font-size="10.5" fill="#1b435c" font-weight="700">ออฟฟิศ (อโศก)</text>
        </g>
      ` : ''}
      ${userPt ? `
        <g>
          <circle cx="${userPt.x}" cy="${userPt.y}" r="11" fill="#1b4d3e" opacity="0.18" />
          <circle cx="${userPt.x}" cy="${userPt.y}" r="5.5" fill="#10b981" stroke="#fff" stroke-width="2" />
          <text x="${userPt.x + 8}" y="${userPt.y - 6}" font-size="10.5" fill="#065f46" font-weight="700">ตำแหน่งฉัน (GPS)</text>
        </g>
      ` : ''}

      <!-- Discover Item Pins -->
      ${coordItems.slice(0, 45).map((item) => {
        const pt = project(item.lat, item.lng);
        const color = item.kind === 'event' ? '#a63d33' : item.kind === 'venue' ? '#1b4d3e' : '#286652';
        return `
          <g class="map-pin-node" data-map-item="${esc(item.id)}" style="cursor:pointer">
            <circle cx="${pt.x}" cy="${pt.y}" r="6.5" fill="${color}" stroke="#ffffff" stroke-width="1.8" />
            <title>${esc(item.name)} (${esc(item.areaLabel)})</title>
          </g>
        `;
      }).join('')}

      <text x="12" y="18" font-size="10.5" fill="#3a4a42" font-weight="600">แผนที่พิกัดกรุงเทพฯ & แนวรถไฟฟ้า BTS สุขุมวิท (${coordItems.length} พิกัด — แตะหมุดเพื่อดูรายละเอียด)</text>
    </svg>
  `;

  containerEl.querySelectorAll('[data-map-item]').forEach((node) => {
    node.addEventListener('click', () => {
      const selected = coordItems.find((x) => x.id === node.dataset.mapItem);
      if (selected && typeof onSelectItem === 'function') {
        onSelectItem(selected);
      }
    });
  });
}

export function buildGoogleMapsDirectionUrl(lat, lng, label = '') {
  if (typeof lat === 'number' && typeof lng === 'number') {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(label + ' Bangkok')}`;
}
