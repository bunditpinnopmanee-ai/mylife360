/**
 * MyLife 360 — Runtime Configuration & Initial User Context
 * No API secrets are hardcoded here. Users supply credentials via .env (during build/ingestion)
 * or locally via Settings -> API & Cloud Integration (stored only in local IndexedDB on device).
 */

export const APP_VERSION = '2.0.0';
export const DB_NAME = 'mylife360_db';
export const DB_VERSION = 2;
export const LEGACY_LOCALSTORAGE_KEY = 'mylife360_v1';

export const DEFAULT_USER_PROFILE = {
  id: 'owner_profile',
  displayName: 'CEO · ATL Recovery',
  language: 'th',
  city: 'กรุงเทพมหานคร (Bangkok, Thailand)',
  homeArea: 'สำโรง (Samrong)',
  homeCoords: { lat: 13.6453, lng: 100.5960 },
  workplace: 'Exchange Tower, อโศก (Asoke, Bangkok)',
  workplaceCoords: { lat: 13.7367, lng: 100.5608 },
  commuteMinutes: 40,
  wakeTime: '08:30',
  sleepTarget: '00:30',
  officeArrival: '10:00',
  officeDeparture: '18:30',
  workDaysNote: 'จันทร์–ศุกร์ เต็มเวลา · เสาร์ ครึ่งวัน · อาทิตย์ วันพักผ่อนหลัก',
  exercisePreference: 'ช่วงเย็น (Evening)',
  exerciseLocation: 'ฟิตเนสคอนโด (Condominium Gym)',
  dailyStepsTarget: 8000,
  weeklyExerciseSessionsTarget: 4,
  weeklyAerobicMinutesTarget: 150,
  weeklyStrengthDaysTarget: 2,
  waterTargetGlasses: 8,
  sedentaryBreakMinutes: 55,
  sedentaryReminderEnabled: false,
  exerciseReminderTime: '19:30',
  priorities: [
    'ใช้เวลาคุณภาพกับคนรัก (Spending time with partner)',
    'ท่องเที่ยวและพักผ่อน (Travel and relaxation)',
    'เวลาส่วนตัวและชีวิตสังคม (Personal time and social life)',
    'เพื่อนและสร้างเครือข่าย (Friends and networking)',
    'งานอดิเรกและเทคโนโลยี (Hobbies and technology interests)'
  ]
};

export const BANGKOK_AREA_CENTERS = {
  'bangkok': { label: 'กรุงเทพฯ', lat: 13.7462, lng: 100.5347, radiusMeters: 7000 },
  'samrong': { label: 'สำโรง', lat: 13.6453, lng: 100.5960, radiusMeters: 3800 },
  'sukhumvit': { label: 'สุขุมวิท', lat: 13.7308, lng: 100.5695, radiusMeters: 4000 },
  'asoke': { label: 'อโศก', lat: 13.7370, lng: 100.5604, radiusMeters: 2500 },
  'bangna': { label: 'บางนา', lat: 13.6682, lng: 100.6048, radiusMeters: 4500 },
  'srinakarin': { label: 'ศรีนครินทร์', lat: 13.6897, lng: 100.6462, radiusMeters: 4800 },
  'greater_bangkok': { label: 'ปริมณฑล (Greater Bangkok)', lat: 13.7563, lng: 100.5018, radiusMeters: 15000 }
};

export const BTS_MRT_STATIONS = [
  { name: 'BTS สำโรง (Samrong) / MRT สายสีเหลือง', lat: 13.6453, lng: 100.5960 },
  { name: 'BTS แบริ่ง (Bearing)', lat: 13.6612, lng: 100.6019 },
  { name: 'BTS บางนา (Bang Na)', lat: 13.6683, lng: 100.6048 },
  { name: 'BTS อุดมสุข (Udom Suk)', lat: 13.6799, lng: 100.6096 },
  { name: 'BTS ปุณณวิถี (Punnawithi)', lat: 13.6891, lng: 100.6093 },
  { name: 'BTS อ่อนนุช (On Nut)', lat: 13.7057, lng: 100.6010 },
  { name: 'BTS ทองหล่อ (Thong Lo)', lat: 13.7242, lng: 100.5786 },
  { name: 'BTS พร้อมพงษ์ (Phrom Phong)', lat: 13.7304, lng: 100.5698 },
  { name: 'BTS อโศก / MRT สุขุมวิท', lat: 13.7370, lng: 100.5604 },
  { name: 'MRT ศูนย์การประชุมแห่งชาติสิริกิติ์ (QSNCC)', lat: 13.7229, lng: 100.5590 },
  { name: 'BTS ชิดลม (Chit Lom)', lat: 13.7441, lng: 100.5431 },
  { name: 'BTS สยาม (Siam)', lat: 13.7456, lng: 100.5341 },
  { name: 'MRT สีลม / BTS ศาลาแดง', lat: 13.7292, lng: 100.5364 },
  { name: 'BTS สะพานตากสิน (Saphan Taksin Pier)', lat: 13.7188, lng: 100.5141 },
  { name: 'MRT สายสีเหลือง สวนหลวง ร.9 (Seacon)', lat: 13.6946, lng: 100.6472 },
  { name: 'MRT สายสีชมพู อิมแพ็ค เมืองทองธานี', lat: 13.9126, lng: 100.5484 }
];

export function getRuntimeIntegrationConfig(savedSettings = {}) {
  const winEnv = (typeof window !== 'undefined' && window.__MYLIFE360_ENV__) ? window.__MYLIFE360_ENV__ : {};
  let defaultFeedUrl = './data/discover-feed.json';
  try {
    defaultFeedUrl = new URL('../data/discover-feed.json', import.meta.url).href;
  } catch {
    // Keep relative path fallback
  }
  return {
    googlePlacesApiKey: savedSettings.googlePlacesApiKey || winEnv.GOOGLE_PLACES_API_KEY || '',
    googleMapsApiKey: savedSettings.googleMapsApiKey || winEnv.GOOGLE_MAPS_API_KEY || '',
    ticketmasterApiKey: savedSettings.ticketmasterApiKey || winEnv.TICKETMASTER_API_KEY || '',
    eventFeedUrl: savedSettings.eventFeedUrl || winEnv.DISCOVER_FEED_URL || defaultFeedUrl,
    overpassEndpoint: savedSettings.overpassEndpoint || winEnv.OVERPASS_API_URL || 'https://overpass-api.de/api/interpreter',
    firebaseProjectId: savedSettings.firebaseProjectId || winEnv.FIREBASE_PROJECT_ID || '',
    firebaseApiKey: savedSettings.firebaseApiKey || winEnv.FIREBASE_API_KEY || '',
    firebaseAuthToken: savedSettings.firebaseAuthToken || '',
    fcmVapIdKey: savedSettings.fcmVapIdKey || winEnv.FIREBASE_FCM_VAPID_KEY || ''
  };
}
