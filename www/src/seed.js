/**
 * MyLife 360 — Authentic Initial Seed Configuration
 * Contains ONLY user-specified personal schedule, health historical baseline (marked explicitly),
 * ATL Recovery company structure/targets, and verified Bangkok event venue directory.
 * Contains ZERO fabricated live events, ZERO fake restaurant openings, and ZERO fake business results.
 */

import { DEFAULT_USER_PROFILE } from './config.js';

export const DEFAULT_WEEKDAY_SCHEDULE = [
  { id: 'sch_01', startTime: '08:30', endTime: '09:10', title: 'ตื่นนอนและอาหารเช้า (Wake up & Breakfast)', category: 'personal', dayScope: 'workday' },
  { id: 'sch_02', startTime: '09:10', endTime: '09:50', title: 'เดินทางจากสำโรงไปอโศก (Commute to Asoke)', category: 'commute', dayScope: 'workday' },
  { id: 'sch_03', startTime: '10:00', endTime: '10:15', title: 'ตรวจ Business Dashboard & ภาพรวมทีม', category: 'business', dayScope: 'workday' },
  { id: 'sch_04', startTime: '10:15', endTime: '11:30', title: 'งานขายและดูแลลูกค้าสำคัญ (Sales & Key Customers)', category: 'work', dayScope: 'workday' },
  { id: 'sch_05', startTime: '11:30', endTime: '12:00', title: 'ตอบอีเมลรอบที่ 1 (Email Session 1)', category: 'email', dayScope: 'workday' },
  { id: 'sch_06', startTime: '12:00', endTime: '12:45', title: 'บริหารเคสกู้ข้อมูลสำคัญ (Case Management)', category: 'work', dayScope: 'workday' },
  { id: 'sch_07', startTime: '12:45', endTime: '13:30', title: 'อาหารกลางวันและเดินออกกำลังกาย (Lunch & Walking)', category: 'health', dayScope: 'workday' },
  { id: 'sch_08', startTime: '13:30', endTime: '15:00', title: 'CEO Focus Time — พัฒนาระบบธุรกิจ', category: 'business', dayScope: 'workday' },
  { id: 'sch_09', startTime: '15:00', endTime: '15:15', title: 'พักสายตาและเดินยืดเส้น (Movement Break)', category: 'health', dayScope: 'workday' },
  { id: 'sch_10', startTime: '15:15', endTime: '16:15', title: 'ติดตามใบเสนอราคาและยอดขาย (Sales Follow-up)', category: 'work', dayScope: 'workday' },
  { id: 'sch_11', startTime: '16:15', endTime: '16:45', title: 'ตอบอีเมลรอบที่ 2 (Email Session 2)', category: 'email', dayScope: 'workday' },
  { id: 'sch_12', startTime: '16:45', endTime: '17:45', title: 'ตัดสินใจเชิงบริหาร (Business Decisions)', category: 'business', dayScope: 'workday' },
  { id: 'sch_13', startTime: '17:45', endTime: '18:30', title: 'สรุปงานประจำวันและมอบหมายทีม (Daily Review & Delegation)', category: 'business', dayScope: 'workday' },
  { id: 'sch_14', startTime: '18:30', endTime: '19:10', title: 'เดินทางกลับสำโรง (Commute Home)', category: 'commute', dayScope: 'workday' }
];

export const DEFAULT_EVENING_AND_WEEKEND_PLAN = [
  { id: 'eve_mon', dayOfWeek: 1, dayLabel: 'วันจันทร์', startTime: '19:30', endTime: '20:30', title: 'Strength Training A (ฟิตเนสคอนโด)', category: 'exercise', notes: 'ฝึกกล้ามเนื้อส่วนบนและแกนกลางลำตัว 45–60 นาที' },
  { id: 'eve_tue', dayOfWeek: 2, dayLabel: 'วันอังคาร', startTime: '19:15', endTime: '21:30', title: 'Date Night กับคนรัก', category: 'partner', notes: 'เวลาคุณภาพ ดินเนอร์ หรือกิจกรรมคู่รัก' },
  { id: 'eve_wed', dayOfWeek: 3, dayLabel: 'วันพุธ', startTime: '19:30', endTime: '20:20', title: 'Cardio Session (ฟิตเนสคอนโด)', category: 'exercise', notes: 'แอโรบิกระดับปานกลาง 40–45 นาที เพื่อสุขภาพหัวใจและไขมัน' },
  { id: 'eve_thu', dayOfWeek: 4, dayLabel: 'วันพฤหัสบดี', startTime: '19:30', endTime: '20:30', title: 'Strength Training B (ฟิตเนสคอนโด)', category: 'exercise', notes: 'ฝึกกล้ามเนื้อขา หลัง สะโพก 45–60 นาที' },
  { id: 'eve_fri', dayOfWeek: 5, dayLabel: 'วันศุกร์', startTime: '19:15', endTime: '22:00', title: 'Social Night · เพื่อนและเครือข่าย', category: 'social', notes: 'สังสรรค์ พบปะเพื่อน หรือ Networking' },
  { id: 'eve_sat', dayOfWeek: 6, dayLabel: 'วันเสาร์', startTime: '10:00', endTime: '19:30', title: 'ทำงานครึ่งวัน · งานอดิเรกเทคโนโลยี & Cardio เย็น', category: 'hobby', notes: 'เช้า: ตรวจงานครึ่งวัน · บ่าย: งานอดิเรก · เย็น: Cardio 40 นาที' },
  { id: 'eve_sun', dayOfWeek: 0, dayLabel: 'วันอาทิตย์', startTime: '09:30', endTime: '21:00', title: 'Personal Day & Relaxation (วันหยุดพักผ่อนเต็มวัน)', category: 'personal', notes: 'ท่องเที่ยว พักผ่อน ครอบครัว และคนรัก งดงานประจำ' }
];

export const DEFAULT_SCORECARD_TARGETS = [
  { id: 'sc_partner', title: 'เวลาคุณภาพกับคนรัก (Date Night / Partner Time)', target: 2, unit: 'ครั้ง/สัปดาห์', category: 'partner' },
  { id: 'sc_exercise', title: 'ออกกำลังกายตามแผน (ฟิตเนสคอนโด)', target: 4, unit: 'ครั้ง/สัปดาห์', category: 'exercise' },
  { id: 'sc_steps', title: 'เดินอย่างน้อย 8,000 ก้าว', target: 5, unit: 'วัน/สัปดาห์', category: 'health' },
  { id: 'sc_sleep', title: 'นอนหลับตรงเวลา (00:30–08:30)', target: 6, unit: 'คืน/สัปดาห์', category: 'health' },
  { id: 'sc_social', title: 'พบเพื่อน / สังคม / Networking', target: 1, unit: 'ครั้ง/สัปดาห์', category: 'social' },
  { id: 'sc_hobby', title: 'เวลาสำหรับงานอดิเรก & เทคโนโลยี', target: 3, unit: 'ชั่วโมง/สัปดาห์', category: 'hobby' },
  { id: 'sc_dayoff', title: 'วันหยุดพักผ่อนเต็มวัน (วันอาทิตย์)', target: 1, unit: 'วัน/สัปดาห์', category: 'personal' },
  { id: 'sc_depart', title: 'ออกจากออฟฟิศอโศกตามเป้า 18:30', target: 5, unit: 'วัน/สัปดาห์', category: 'work' }
];

export const DEFAULT_WORKOUT_PROGRAM = [
  { id: 'wp_mon', dayOfWeek: 1, dayName: 'วันจันทร์', title: 'Strength A — Upper Body & Core', type: 'strength', targetMinutes: 45, location: 'Condominium Gym', exercises: 'Chest Press, Lat Pulldown, Seated Row, Shoulder Press, Plank' },
  { id: 'wp_wed', dayOfWeek: 3, dayName: 'วันพุธ', title: 'Cardio — Zone 2 Aerobic', type: 'aerobic', targetMinutes: 45, location: 'Condominium Gym', exercises: 'เดินชัน Incline Treadmill หรือ ปั่นจักรยานต่อเนื่อง 45 นาที' },
  { id: 'wp_thu', dayOfWeek: 4, dayName: 'วันพฤหัสบดี', title: 'Strength B — Lower Body & Posterior', type: 'strength', targetMinutes: 45, location: 'Condominium Gym', exercises: 'Goblet Squat / Leg Press, Romanian Deadlift, Lunges, Back Extension' },
  { id: 'wp_sat', dayOfWeek: 6, dayName: 'วันเสาร์', title: 'Cardio — Endurance & Active Recovery', type: 'aerobic', targetMinutes: 45, location: 'Condominium Gym / สวนสาธารณะ', exercises: 'ปั่นจักรยาน เดินเร็ว หรือว่ายน้ำ 45–60 นาที' }
];

/**
 * Historical user-provided lipid values from Section 3 Module B.
 * Strictly flagged as historical baseline so the user knows to verify/update the exact lab date.
 */
export const HISTORICAL_BLOOD_TEST_SEED = {
  id: 'lab_historical_baseline',
  testDate: '2025-12-01',
  dateEstimated: true,
  isHistoricalBaseline: true,
  totalCholesterol: 272,
  ldl: 176,
  hdl: 95,
  triglycerides: 103,
  fastingGlucose: null,
  notes: 'ค่าประวัติเดิมที่ผู้ใช้ระบุไว้ตั้งต้น (ไม่ใช่ผลตรวจทางการแพทย์ปัจจุบัน กรุณาแก้ไขวันที่ตรวจจริงหรือเพิ่มผลตรวจรอบใหม่)'
};

export const ATL_BUSINESS_CONFIG = {
  companyName: 'ATL Recovery',
  businessType: 'Data Recovery Services (บริการกู้คืนข้อมูลครบวงจร)',
  location: 'Exchange Tower, Asoke, Bangkok',
  website: 'https://www.atlrecovery.net/',
  sixMonthObjective: 'พัฒนาระบบให้ ATL Recovery ดำเนินงานได้อย่างมีประสิทธิภาพโดยที่เจ้าของไม่ต้องตอบและจัดการลูกค้าทุกคนด้วยตัวเอง',
  historicalReference: {
    note: 'ข้อมูลอ้างอิงในอดีตสำหรับตั้งค่าเริ่มต้น (ไม่ใช่ยอดขายจริงของเดือนปัจจุบัน)',
    approxCasesPerMonth: 150,
    approxAvgRevenuePerCaseThb: 5000,
    approxGoogleAdsBudgetThb: 35000
  },
  kpiTargets: {
    adminInquiryMinPct: 70,
    ceoInquiryInitialMaxPct: 30,
    ceoInquiryTargetMaxPct: 25,
    quotationFollowUpMinPct: 95,
    maxUnassignedCriticalTasks: 0,
    weeklyCeoReviewsTarget: 1
  },
  services: [
    'HDD Recovery',
    'SSD Recovery',
    'NAS Recovery',
    'RAID Recovery',
    'Server Recovery',
    'CCTV Recovery',
    'Memory Card Recovery',
    'Mobile Data Recovery',
    'Ransomware Recovery',
    'Digital Forensics'
  ],
  defaultTeam: [
    { id: 'emp_admin_1', name: 'Admin 1 (ฝ่ายรับเคสและดูแลลูกค้า)', role: 'Admin', targetKpi: 'รับเรื่องและตอบคำถามมาตรฐาน ≥35% ของเคสทั้งหมด' },
    { id: 'emp_admin_2', name: 'Admin 2 (ฝ่ายใบเสนอราคาและติดตามผล)', role: 'Admin', targetKpi: 'ออกใบเสนอราคาและติดตามผลครบ ≥95% ตามกำหนด' },
    { id: 'emp_tech_1', name: 'Technician 1 (วิศวกรกู้ข้อมูล)', role: 'Technician', targetKpi: 'ตรวจประเมินสื่อบันทึกข้อมูลตาม SLA และอัปเดตสถานะเคส' },
    { id: 'emp_mgr_1', name: 'Manager 1 (ผู้จัดการปฏิบัติการ)', role: 'Manager', targetKpi: 'ควบคุมคิวงาน ตรวจเคสเร่งด่วน และสรุปรายงานประจำสัปดาห์ให้ CEO' }
  ]
};

export const DEFAULT_BUSINESS_GOALS = [
  { id: 'bg_1', phase: 'เดือนที่ 1', title: 'จัดทำ SOP รับเคสและสคริปต์ตอบลูกค้ามาตรฐานทั้ง 10 บริการ', targetMetric: 'SOP ครบ 10 บริการ', progressPct: 0, status: 'in_progress' },
  { id: 'bg_2', phase: 'เดือนที่ 2', title: 'โอนงานตอบแชท/โทรศัพท์เบื้องต้นให้ Admin ดูแล ≥70%', targetMetric: 'Admin ≥70% / CEO ≤30%', progressPct: 0, status: 'pending' },
  { id: 'bg_3', phase: 'เดือนที่ 3', title: 'วางระบบติดตามใบเสนอราคาอัตโนมัติครบ 95%', targetMetric: 'Follow-up ≥95%', progressPct: 0, status: 'pending' },
  { id: 'bg_4', phase: 'เดือนที่ 4', title: 'กำหนดเกณฑ์ราคาและอำนาจตัดสินใจให้ Manager ลดเคสที่ต้องถาม CEO', targetMetric: 'CEO ตอบเอง ≤25%', progressPct: 0, status: 'pending' },
  { id: 'bg_5', phase: 'เดือนที่ 5', title: 'วัดผล ROAS ของ Google Ads แยกรายบริการ (RAID/NAS/Server/HDD)', targetMetric: 'รายงานกำไรรายเดือนชัดเจน', progressPct: 0, status: 'pending' },
  { id: 'bg_6', phase: 'เดือนที่ 6', title: 'ทดสอบให้ทีมรันงานประจำวันเต็มสัปดาห์โดย CEO ประชุมรีวิวสัปดาห์ละ 1 ครั้ง', targetMetric: 'Weekly CEO Review 1 ครั้ง/สัปดาห์', progressPct: 0, status: 'pending' }
];

export const DEFAULT_IMPROVEMENT_CHECKLIST = [
  { id: 'chk_1', category: 'SOP & Admin', title: 'สร้างข้อความมาตรฐาน (Quick Replies) สำหรับเคส HDD / SSD / Memory Card', done: false },
  { id: 'chk_2', category: 'SOP & Admin', title: 'จัดทำแบบฟอร์มคัดกรองเคสด่วน (RAID / Server / Ransomware / Forensics)', done: false },
  { id: 'chk_3', category: 'Sales & Quote', title: 'ตั้งกติกาติดตามใบเสนอราคาภายใน 24 ชม. และ 72 ชม. หลังแจ้งราคา', done: false },
  { id: 'chk_4', category: 'Delegation', title: 'กำหนดตารางราคาเบื้องต้นที่ Admin แจ้งได้ทันทีโดยไม่ต้องรอ CEO', done: false },
  { id: 'chk_5', category: 'Operations', title: 'กำหนดให้ทุกงานสำคัญ (Critical) ต้องระบุผู้รับผิดชอบชัดเจน (ห้ามมีงานไร้เจ้าของ)', done: false },
  { id: 'chk_6', category: 'Marketing', title: 'ติดแท็กแหล่งที่มาลูกค้า (Google Ads / เว็บไซต์ / Walk-in / ลูกค้าองค์กร) ทุกเคส', done: false },
  { id: 'chk_7', category: 'Management', title: 'ล็อกเวลา Weekly CEO Review ทุกสัปดาห์กับ Manager และทีม Admin', done: false }
];

/**
 * Verified Bangkok & Greater Bangkok Event Venues Directory (Section 3 Module D3)
 * Every entry contains authentic coordinates, official website, transit access, and verified venue status.
 * NOTE: These are real permanent venues (not fabricated events).
 */
export const VERIFIED_BANGKOK_VENUES = [
  {
    id: 'venue_tdp',
    name: 'True Digital Park (ทรู ดิจิทัล พาร์ค)',
    area: 'sukhumvit',
    areaLabel: 'สุขุมวิท 101 / ปุณณวิถี',
    lat: 13.6863,
    lng: 100.6110,
    venueTypes: ['Workshops', 'Networking Events', 'Exhibitions', 'Cafe', 'Hobby Discovery'],
    openingHours: 'ทุกวัน 10:00–22:00',
    priceEstimate: 'เข้าพื้นที่ฟรี (ราคาตามร้านและอีเวนต์)',
    officialWebsite: 'https://www.truedigitalpark.com/',
    eventsUrl: 'https://www.truedigitalpark.com/en/events',
    source: 'Official Venue Directory (truedigitalpark.com)',
    verificationStatus: 'verified_venue',
    description: 'ศูนย์กลาง Tech, Startup, Co-working, คาเฟ่ และอีเวนต์เทคโนโลยี/เวิร์กช็อป เชื่อม Skywalk จาก BTS ปุณณวิถี'
  },
  {
    id: 'venue_cloud11',
    name: 'Cloud 11 (คลาวด์ อีเลฟเว่น)',
    area: 'sukhumvit',
    areaLabel: 'สุขุมวิท / อุดมสุข–ปุณณวิถี',
    lat: 13.6826,
    lng: 100.6095,
    venueTypes: ['Art and Creative Activities', 'Networking Events', 'Workshops', 'Outdoor Activities'],
    openingHours: 'ตรวจสอบเวลาเปิดโซนกิจกรรมจากเว็บไซต์ทางการ',
    priceEstimate: 'ตรวจสอบจากผู้จัดงาน',
    officialWebsite: 'https://www.cloud11bangkok.com/',
    eventsUrl: 'https://www.cloud11bangkok.com/',
    source: 'Official Venue Directory (cloud11bangkok.com)',
    verificationStatus: 'verified_venue',
    description: 'ฮับของ Creator Economy, สตูดิโอสร้างสรรค์ และพื้นที่สวนลอยฟ้าขนาดใหญ่ย่านสุขุมวิทใต้'
  },
  {
    id: 'venue_bitec',
    name: 'BITEC Bang Na (ไบเทค บางนา)',
    area: 'bangna',
    areaLabel: 'บางนา',
    lat: 13.6692,
    lng: 100.6097,
    venueTypes: ['Exhibitions', 'Concerts', 'Festivals', 'Networking Events', 'Hobby Discovery'],
    openingHours: 'ตามเวลาจัดงานแสดงสินค้าและคอนเสิร์ต (ทั่วไป 10:00–20:00)',
    priceEstimate: 'ฟรี–ตามราคาบัตรงานแสดง/คอนเสิร์ต',
    officialWebsite: 'https://www.bitec.co.th/',
    eventsUrl: 'https://www.bitec.co.th/th/event',
    source: 'Official Venue Directory (bitec.co.th)',
    verificationStatus: 'verified_venue',
    description: 'ศูนย์นิทรรศการและการประชุมไบเทค บางนา เดินทางสะดวกจากสำโรงและอโศกด้วย BTS บางนา (ทางเชื่อม Skywalk)'
  },
  {
    id: 'venue_qsncc',
    name: 'ศูนย์การประชุมแห่งชาติสิริกิติ์ (QSNCC)',
    area: 'asoke',
    areaLabel: 'อโศก / รัชดาภิเษก',
    lat: 13.7235,
    lng: 100.5593,
    venueTypes: ['Exhibitions', 'Festivals', 'Workshops', 'Cafe', 'Outdoor Activities'],
    openingHours: 'ทุกวัน 07:00–21:00',
    priceEstimate: 'เข้าอาคารฟรี (บางนิทรรศการมีบัตรเข้าชม)',
    officialWebsite: 'https://www.qsncc.com/',
    eventsUrl: 'https://www.qsncc.com/th/whats-on/event-calendar',
    source: 'Official Venue Directory (qsncc.com)',
    verificationStatus: 'verified_venue',
    description: 'ศูนย์การประชุมระดับนานาชาติใกล้ที่ทำงานอโศกเพียง 1 สถานี MRT เชื่อมสวนป่าเบญจกิติและโซนร้านอาหาร/คาเฟ่'
  },
  {
    id: 'venue_centralworld',
    name: 'CentralWorld (เซ็นทรัลเวิลด์)',
    area: 'bangkok',
    areaLabel: 'ราชประสงค์ / ชิดลม',
    lat: 13.7466,
    lng: 100.5393,
    venueTypes: ['Popular Restaurants', 'Rooftop', 'Festivals', 'Exhibitions', 'Couple Activities', 'Family Restaurants'],
    openingHours: 'ทุกวัน 10:00–22:00 (โซน Rooftop เปิดถึงดึก)',
    priceEstimate: '฿฿–฿฿฿฿',
    officialWebsite: 'https://www.centralworld.co.th/',
    eventsUrl: 'https://www.centralworld.co.th/th/happening',
    source: 'Official Venue Directory (centralworld.co.th)',
    verificationStatus: 'verified_venue',
    description: 'แลนด์มาร์กไลฟ์สไตล์ใจกลางกรุงเทพฯ รวมร้านอาหารยอดนิยม บุฟเฟต์ Rooftop และลานกิจกรรมเทศกาลตลอดปี'
  },
  {
    id: 'venue_paragon',
    name: 'Siam Paragon (สยามพารากอน)',
    area: 'bangkok',
    areaLabel: 'สยาม',
    lat: 13.7462,
    lng: 100.5347,
    venueTypes: ['Fine Dining', 'Trending Restaurants', 'New Cafe', 'Exhibitions', 'Concerts', 'Family Activities'],
    openingHours: 'ทุกวัน 10:00–22:00',
    priceEstimate: '฿฿–฿฿฿฿',
    officialWebsite: 'https://www.siamparagon.co.th/',
    eventsUrl: 'https://www.siamparagon.co.th/happening',
    source: 'Official Venue Directory (siamparagon.co.th)',
    verificationStatus: 'verified_venue',
    description: 'ศูนย์รวมร้านอาหารระดับนานาชาติ คาเฟ่เปิดใหม่ Royal Paragon Hall และกิจกรรมครอบครัวเชื่อมต่อ BTS สยาม'
  },
  {
    id: 'venue_seacon',
    name: 'Seacon Square Srinakarin (ซีคอนสแควร์ ศรีนครินทร์)',
    area: 'srinakarin',
    areaLabel: 'ศรีนครินทร์',
    lat: 13.6942,
    lng: 100.6478,
    venueTypes: ['General Buffet', 'Family Restaurants', 'Festivals', 'Art and Creative Activities', 'Hobby Discovery'],
    openingHours: 'ทุกวัน 10:30–21:30',
    priceEstimate: '฿–฿฿฿',
    officialWebsite: 'https://www.seaconsquare.com/',
    eventsUrl: 'https://www.facebook.com/SeaconSquareFanPage',
    source: 'Official Venue Directory (seaconsquare.com)',
    verificationStatus: 'verified_venue',
    description: 'ศูนย์การค้าขนาดใหญ่ย่านศรีนครินทร์ โดดเด่นด้านลานอีเวนต์ธีมพิเศษ MUNx2 โซนศิลปะ เวิร์กช็อป และบุฟเฟต์ครอบครัว ติด MRT สายสีเหลือง'
  },
  {
    id: 'venue_lumphini',
    name: 'สวนลุมพินี (Lumphini Park)',
    area: 'bangkok',
    areaLabel: 'สีลม / พระราม 4',
    lat: 13.7314,
    lng: 100.5414,
    venueTypes: ['Outdoor Activities', 'Couple Activities', 'Family Activities', 'Volunteering', 'Concerts'],
    openingHours: 'ทุกวัน 04:30–22:00',
    priceEstimate: 'เข้าฟรี',
    officialWebsite: 'https://greener.bangkok.go.th/',
    eventsUrl: 'https://www.bangkok.go.th/',
    source: 'Official Venue Directory (Bangkok Metropolitan Administration)',
    verificationStatus: 'verified_venue',
    description: 'สวนสาธารณะหลักใจกลางเมืองสำหรับเดิน-วิ่ง ปั่นเรือถีบ ดนตรีในสวน และเชื่อมต่อทางเดินสะพานเขียวไปสวนเบญจกิติอโศก'
  },
  {
    id: 'venue_impact',
    name: 'IMPACT เมืองทองธานี (IMPACT Muang Thong Thani)',
    area: 'greater_bangkok',
    areaLabel: 'ปากเกร็ด / นนทบุรี (ปริมณฑล)',
    lat: 13.9118,
    lng: 100.5478,
    venueTypes: ['Concerts', 'Exhibitions', 'Festivals', 'Hobby Discovery'],
    openingHours: 'ตามตารางงานแสดงสินค้าและคอนเสิร์ต',
    priceEstimate: 'ฟรี–ตามราคาบัตร',
    officialWebsite: 'https://www.impact.co.th/',
    eventsUrl: 'https://www.impact.co.th/index.php/visitor/event',
    source: 'Official Venue Directory (impact.co.th)',
    verificationStatus: 'verified_venue',
    description: 'ศูนย์แสดงสินค้าและอารีน่าคอนเสิร์ตขนาดใหญ่ที่สุดในปริมณฑล เชื่อมต่อรถไฟฟ้าสายสีชมพูส่วนต่อขยายเข้าเมืองทองธานี'
  },
  {
    id: 'venue_rivercity',
    name: 'River City Bangkok & ท่าเรือสี่พระยา (Chao Phraya Pier)',
    area: 'bangkok',
    areaLabel: 'เจริญกรุง / ริมแม่น้ำเจ้าพระยา',
    lat: 13.7305,
    lng: 100.5136,
    venueTypes: ['Exhibitions', 'Art and Creative Activities', 'River Cruises', 'Dinner Cruises', 'Romantic Dinner', 'Couple Activities'],
    openingHours: 'ทุกวัน 10:00–20:00 (เรือดินเนอร์รอบค่ำ ~19:00–21:30)',
    priceEstimate: 'นิทรรศการฟรี–มีบัตร / ล่องเรือดินเนอร์ตรวจสอบจากผู้ให้บริการ',
    officialWebsite: 'https://rivercitybangkok.com/',
    eventsUrl: 'https://rivercitybangkok.com/exhibitions/',
    source: 'Official Venue Directory (rivercitybangkok.com)',
    verificationStatus: 'verified_venue',
    description: 'ศูนย์ศิลปะและนิทรรศการร่วมสมัยริมแม่น้ำเจ้าพระยา พร้อมท่าเรือหลักสำหรับล่องเรือชมแม่น้ำและดินเนอร์ครูซยามค่ำ'
  }
];

export function buildInitialSeedBundle() {
  return {
    profile: { ...DEFAULT_USER_PROFILE },
    weekdaySchedule: DEFAULT_WEEKDAY_SCHEDULE.map((item) => ({ ...item })),
    eveningPlan: DEFAULT_EVENING_AND_WEEKEND_PLAN.map((item) => ({ ...item })),
    scorecardTargets: DEFAULT_SCORECARD_TARGETS.map((item) => ({ ...item })),
    workoutProgram: DEFAULT_WORKOUT_PROGRAM.map((item) => ({ ...item })),
    historicalLab: { ...HISTORICAL_BLOOD_TEST_SEED },
    businessConfig: JSON.parse(JSON.stringify(ATL_BUSINESS_CONFIG)),
    businessGoals: DEFAULT_BUSINESS_GOALS.map((item) => ({ ...item })),
    improvementChecklist: DEFAULT_IMPROVEMENT_CHECKLIST.map((item) => ({ ...item })),
    verifiedVenues: VERIFIED_BANGKOK_VENUES.map((item) => ({ ...item }))
  };
}
