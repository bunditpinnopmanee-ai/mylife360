# MyLife 360

**แอปพลิเคชันบริหารตารางชีวิต สุขภาพ แดชบอร์ดผู้บริหาร ATL Recovery และแพลตฟอร์มค้นหาร้านอาหาร/กิจกรรมไลฟ์สไตล์ในกรุงเทพฯ และปริมณฑล**  
รองรับทั้งการใช้งานแบบ **Android APK (ผ่าน Capacitor 6)** และ **Progressive Web App (PWA · Offline-First)** โดยใช้ภาษาไทยเป็นภาษาหลักในดีไซน์ **Premium Minimal**

---

## 1. ภาพรวมระบบทั้ง 4 โมดูลหลัก

### 1) หน้าหลัก (Daily Compass) & Module A: My Life + Local Calendar
- **ปฏิทินภายในเครื่อง (Local Calendar):** รองรับมุมมอง **รายวัน (Daily) · รายสัปดาห์ (Weekly) · รายเดือน (Monthly)** พร้อมระบบนัดหมายเกิดซ้ำ (`ทุกวัน`, `จันทร์–ศุกร์`, `รายสัปดาห์`, `รายเดือน`) โดยไม่ต้องล็อกอิน Google Calendar
- **ตารางกิจวัตรมาตรฐานปรับแต่งได้ 100%:** ตั้งค่าเริ่มต้นตามบริบทจริง (ตื่นนอน `08:30`, เดินทางสำโรง ⇄ อโศก ~40 นาที, เข้าออฟฟิศ `10:00`, Email Session 1 & 2, CEO Focus Time, เลิกงานเป้าหมาย `18:30` และแผนกิจกรรมช่วงเย็นจันทร์–อาทิตย์ เช่น เวทเทรนนิ่ง, Date Night วันอังคาร, คาร์ดิโอ, Social Night วันศุกร์, เสาร์ครึ่งวัน/งานอดิเรก, อาทิตย์พักผ่อนเต็มวัน)
- **Task Checklist & Vacation Planner:** เช็กลิสต์งานแยกหมวดหมู่ และระบบวางแผนทริปท่องเที่ยวที่ซิงก์เข้า Local Calendar อัตโนมัติ
- **Weekly Life Scorecard:** วัดสมดุลชีวิต 8 มิติ เชื่อมข้อมูลจริงจากการออกกำลังกาย ก้าวเดิน และนัดหมายในปฏิทิน

### 2) Module B: Health (สุขภาพ ฟิตเนส โภชนาการ และแนวโน้มผลเลือด)
- **บันทึกสุขภาพรายวัน:** น้ำหนัก, รอบเอว, ชั่วโมงนอน (เป้าหมาย `00:30–08:30`), ก้าวเดิน (`8,000+` ก้าว/วัน), ความดันโลหิต (Systolic/Diastolic/Pulse) และปริมาณน้ำดื่ม
- **โปรแกรมออกกำลังกาย & ประวัติการฝึก:** โปรแกรมหลัก 4 วัน/สัปดาห์ที่ฟิตเนสคอนโด (จันทร์ Strength A, พุธ Cardio, พฤหัสบดี Strength B, เสาร์ Cardio) คำนวณเวลาสะสมเทียบเป้าหมาย **แอโรบิก ≥150 นาที/สัปดาห์** และ **เวทเทรนนิ่ง ≥2 วัน/สัปดาห์**
- **แดชบอร์ดผลตรวจเลือดและคอเลสเตอรอล (SVG Trend Chart):** บันทึก Total Cholesterol, LDL, HDL, Triglycerides พร้อมค่าประวัติเดิมตั้งต้น (`TC 272`, `LDL 176`, `HDL 95`, `TG 103 mg/dL`) ที่ระบุชัดเจนว่าเป็นข้อมูลประวัติเดิมของผู้ใช้ สามารถแก้ไขวันที่ตรวจจริงหรือเพิ่มผลตรวจรอบใหม่เพื่อดูแนวโน้มได้ *(แอปนี้ไม่ใช่เครื่องมือวินิจฉัยโรคและไม่ทดแทนคำแนะนำแพทย์)*
- **บันทึกมื้ออาหาร & ตัวเตือนลดพฤติกรรมเนือยนิ่ง:** บันทึกโภชนาการรายมื้อ และตั้งเตือนลุกเดินเปลี่ยนอิริยาบถทุก `50–60` นาที รวมถึงเตือนออกกำลังกายช่วงเย็น

### 3) Module C: Business Management (ATL Recovery CEO Dashboard)
ออกแบบเฉพาะสำหรับ **ATL Recovery** (Exchange Tower อโศก · [atlrecovery.net](https://www.atlrecovery.net/)) ครอบคลุมบริการกู้ข้อมูลทั้ง 10 ประเภท และทีมงาน (Admin 2, Technician 1, Manager 1):
- **แยกข้อมูลอ้างอิงในอดีตและเป้าหมายออกจากผลงานจริงอย่างชัดเจน:** ไม่มีการสร้างตัวเลขยอดขายจำลอง
- **ครบทั้ง 11 ระบบบริหาร:** CEO Dashboard, แผนเป้าหมาย 6 เดือน, เป้าหมายรายเดือน, แผนปฏิบัติการรายสัปดาห์ & บันทึก Weekly CEO Review, ระบบมอบหมายงานทีม (ตรวจจับ **Unassigned Critical Tasks = 0**), ติดตามผลงานพนักงานรายคน, Sales KPI แยกตาม 10 บริการ, ระบบติดตาม Lead Pipeline (วัดสัดส่วน Admin ≥70% : CEO ≤25–30%), ระบบติดตามใบเสนอราคา (เป้า ≥95%), แดชบอร์ดรายได้/กำไรสุทธิ/Google Ads ROAS และ Business Improvement SOP Checklist

### 4) Module D: Discover (ค้นหาร้านอาหาร คาเฟ่ และอีเวนต์ในกรุงเทพฯ & ปริมณฑล)
- **ตัวกรองครบถ้วน:** หมวดร้านอาหาร 11 หมวด (บุฟเฟต์ทั่วไป, บุฟเฟต์โรงแรม, Rooftop, Cafe, New Cafe, Fine Dining, Romantic Dinner ฯลฯ), กิจกรรม 14 หมวด (Workshops, Exhibitions, Concerts, Volunteering, River/Dinner Cruises ฯลฯ), ตัวกรองเวลา 8 รูปแบบ และทำเล 8 โซน (`ใกล้ฉัน GPS`, `อโศก`, `สำโรง`, `สุขุมวิท`, `บางนา`, `ศรีนครินทร์`, `กรุงเทพฯ`, `ปริมณฑล`)
- **สถานที่จัดงานหลัก (Verified Venues):** True Digital Park, Cloud 11, BITEC บางนา, ศูนย์ฯ สิริกิติ์ (QSNCC), CentralWorld, Siam Paragon, Seacon Square ศรีนครินทร์, สวนลุมพินี, IMPACT เมืองทองธานี และ River City Bangkok
- **ระบบดึงข้อมูลสด & แผนที่พิกัด:** ดึงข้อมูลสถานที่จริงผ่าน OpenStreetMap Overpass API (พร้อมระบบสลับเซิร์ฟเวอร์สำรองอัตโนมัติ) และรองรับการเชื่อมต่อ Google Places API / Ticketmaster API พร้อมคำนวณระยะทาง GPS, สถานี **BTS/MRT ที่ใกล้ที่สุด**, คำแนะนำแท็กซี่, คะแนน Trending ที่ตรวจสอบได้ และป้ายสถานะการยืนยันข้อมูล (**ไม่สร้างอีเวนต์หรือร้านอาหารปลอมเด็ดขาด**)
- **Personalization:** บันทึกรายการโปรด, จัดแผน **Date Night / Group Outing / Family Activity**, เพิ่มลง Local Calendar ในคลิกเดียว, แชร์ลิงก์ และทำเครื่องหมายว่าไปมาแล้ว

---

## 2. ค่าใช้จ่ายเซิร์ฟเวอร์ = 0 บาท (Serverless & Free Hosting 100%)

แอปพลิเคชัน **MyLife 360** ถูกออกแบบด้วยสถาปัตยกรรม **Local-First / Serverless 100%** จึง **ไม่มีค่าเช่าเซิร์ฟเวอร์รายเดือน (0 บาท/เดือน)** และไม่จำเป็นต้องตัดฟีเจอร์ใดออก:

| ส่วนประกอบของระบบ | บริการที่ใช้ | ค่าใช้จ่าย | ต้องใช้บัตรเครดิตหรือไม่ |
|---|---|---|---|
| **ฐานข้อมูลส่วนตัว (ตารางชีวิต / สุขภาพ / ธุรกิจ ATL)** | `IndexedDB` ในเครื่องผู้ใช้ + สำรองไฟล์ JSON | **ฟรี 0 บาท** | ไม่ใช้ |
| **โฮสต์เว็บแอป PWA (เปิดผ่านมือถือ/คอม)** | **GitHub Pages** หรือ **Cloudflare Pages** | **ฟรี 0 บาท** | ไม่ใช้ |
| **ระบบสร้างไฟล์ติดตั้ง Android `.apk`** | **GitHub Actions** (ฟรี 2,000 นาที/เดือน) | **ฟรี 0 บาท** | ไม่ใช้ |
| **ดึงข้อมูลร้านอาหาร คาเฟ่ และแผนที่กรุงเทพฯ** | **OpenStreetMap Overpass API** + แผนที่พิกัดในแอป | **ฟรี 0 บาท** | ไม่ใช้ |
| **Cloud Backup เสริม (ทางเลือก — ไม่บังคับ)** | **Firebase Firestore (Spark Plan)** ฟรี 1 GiB | **ฟรี 0 บาท** | ไม่ใช้ |

> **สำคัญเรื่องความเป็นส่วนตัว:** แม้จะวางเว็บแอปบน GitHub Pages ฟรี ข้อมูลสุขภาพ ตารางชีวิต และตัวเลขธุรกิจ ATL Recovery ของคุณ **จะไม่ถูกส่งไปเก็บไว้บน GitHub** แต่จะถูกเก็บไว้เฉพาะในฐานข้อมูลภายในเครื่องโทรศัพท์หรือคอมพิวเตอร์ของคุณเท่านั้น

---

## 3. สอนวิธีนำแอปขึ้นโฮสต์ฟรี & ติดตั้งลงมือถือ Android (ทีละขั้นตอน)

### ทางเลือก ก: ใช้ฟรีผ่าน GitHub Pages + สร้างไฟล์ Android APK อัตโนมัติ (แนะนำที่สุด · ฟรี 0 บาท)

1. สมัครบัญชีฟรีที่ [github.com](https://github.com/) (หากมีแล้วข้ามขั้นตอนนี้)
2. กดปุ่ม **New repository** ตั้งชื่อเช่น `mylife360` เลือกเป็น **Public** (เพื่อให้ใช้ GitHub Pages และ GitHub Actions ได้ฟรีไม่จำกัด) แล้วกด **Create repository**
3. อัปโหลดไฟล์ทั้งหมดในโฟลเดอร์โปรเจกต์นี้ขึ้น GitHub:
   - **วิธีอัปโหลดผ่านหน้าเว็บ (ไม่ต้องลงโปรแกรม Git):** ในหน้า Repository ที่เพิ่งสร้าง กดลิงก์ **uploading an existing file** แล้วลากไฟล์และโฟลเดอร์ทั้งหมดใน `mylife360-complete` (ยกเว้น `node_modules`) ลงไป แล้วกด **Commit changes**
   - **หรือวิธีอัปโหลดผ่านคำสั่ง Git (ถ้ามี Git ในเครื่อง):**
     ```bash
     git init
     git add .
     git commit -m "Release MyLife 360 v2.0.0"
     git branch -M main
     git remote add origin https://github.com/<ชื่อผู้ใช้ของคุณ>/mylife360.git
     git push -u origin main
     ```
4. **เปิดเว็บแอป PWA ฟรี:**
   - ในหน้า GitHub ของโปรเจกต์ ไปที่แท็บ **Settings** → เมนูซ้ายเลือก **Pages**
   - ตรงหัวข้อ **Build and deployment → Source** เปลี่ยนจาก `Deploy from a branch` เป็น **`GitHub Actions`**
   - รอประมาณ 1–2 นาที แล้วเปิดแท็บ **Actions** จะเห็นลิงก์เว็บไซต์ `https://<ชื่อผู้ใช้>.github.io/mylife360/`
   - นำลิงก์นี้ไปเปิดในแอป **Chrome บนมือถือ Android** → กดปุ่มเมนู `⋮` มุมขวาบน → เลือก **เพิ่มลงในหน้าจอหลัก / ติดตั้งแอป (Install app)** แอปจะกลายเป็นไอคอนบนมือถือและใช้งานแบบออฟไลน์ได้ทันที!
5. **ดาวน์โหลดไฟล์ Android `.apk` ฟรี:**
   - ในหน้า GitHub ไปที่แท็บ **Actions** → คลิกเมนูซ้าย **`Build, Test & Release Android APK`** → กดปุ่ม **`Run workflow`**
   - รอประมาณ 3 นาทีเมื่อขึ้นเครื่องหมายถูกสีเขียว เลื่อนลงมาด้านล่างหัวข้อ **Artifacts** แล้วคลิกดาวน์โหลด **`MyLife360-debug-apk`**
   - แตกไฟล์ ZIP จะได้ไฟล์ `app-debug.apk` ส่งเข้ามือถือ Android แล้วกดติดตั้งได้ทันทีโดยไม่มีค่าใช้จ่ายใดๆ

### ทางเลือก ข: โฮสต์ฟรีแบบซ่อนโค้ดเป็นส่วนตัว (Private Repo) ด้วย Cloudflare Pages (ฟรี 0 บาท)
หากต้องการตั้งค่า GitHub Repository เป็น **Private** และโฮสต์เว็บฟรี:
1. ตั้งค่า GitHub Repository ของคุณเป็น **Private**
2. สมัครบัญชีฟรีที่ [pages.cloudflare.com](https://pages.cloudflare.com/) (ไม่ต้องเสียค่าบริการ)
3. กด **Create a project → Connect to Git** เลือก Repository `mylife360`
4. ตั้งค่า Build output directory เป็น `www` (และ Build command เว้นว่างไว้ได้เลยเพราะเตรียมไฟล์ใน `www/` ไว้พร้อมแล้ว) จากนั้นกด **Save and Deploy** จะได้ URL `https://mylife360-xxx.pages.dev` พร้อม SSL ฟรีตลอดชีพ

### ทางเลือก ค: รันทดสอบในเครื่องคอมพิวเตอร์ (Local Dev)
หากเครื่องติดตั้ง **Node.js 20+** ไว้แล้ว:
```bash
npm install
npm run lint
npm test
npm start
```
แล้วเปิดเบราว์เซอร์ที่ `http://localhost:4173`

---

## 4. วิธีสร้างไฟล์ติดตั้ง Android APK (Debug & Signed Release)

โปรเจกต์นี้ตั้งค่า GitHub Actions (`.github/workflows/android-release.yml`) ไว้ครบถ้วนแล้ว:

1. **Debug APK (พร้อมติดตั้งทดสอบทันที):**
   - เมื่อ Push โค้ดขึ้น GitHub ให้เปิดแท็บ **Actions → Build, Test & Release Android APK**
   - ดาวน์โหลดไฟล์ Artifact ชื่อ **`MyLife360-debug-apk`** แตกไฟล์ ZIP แล้วนำ `app-debug.apk` ไปติดตั้งบนเครื่อง Android ได้ทันที
2. **Signed Release APK และสร้าง Versioned Release อัตโนมัติ:**
   - ตั้งค่า GitHub Repository Secrets 4 รายการ (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) ตามคู่มือใน [docs/ANDROID_BUILD.md](docs/ANDROID_BUILD.md)
   - เมื่อสั่ง Push Tag เช่น `git tag v2.0.0 && git push origin v2.0.0` ระบบจะสร้างทั้ง `app-debug.apk` และ `app-release.apk` ที่ลงนามแล้ว พร้อมเปิดหน้า **GitHub Release** ให้อัตโนมัติ

---

## 5. การตั้งค่า API Keys เสริมและความปลอดภัยข้อมูล

1. คัดลอกไฟล์ `.env.example` เป็น `.env` (สำหรับการรันสคริปต์ดึงข้อมูล `npm run ingest:discover`) หรือกรอก API Key ในหน้า **ตั้งค่า (ปุ่มรูปเฟืองมุมขวาบนของแอป)**
2. รหัส API Key ที่กรอกในแอปจะถูกเก็บเฉพาะในฐานข้อมูล IndexedDB บนเครื่องของคุณเท่านั้น และ **ถูกตัดออกอัตโนมัติเมื่อกด Export JSON** เพื่อป้องกันคีย์รั่วไหล
3. ห้าม Commit ไฟล์ `.env`, `*.jks`, `*.keystore` หรือ `google-services.json` ขึ้น GitHub สาธารณะ (ป้องกันไว้แล้วใน `.gitignore` และสคริปต์ตรวจจับคีย์รั่วไหล `npm run lint`)

---

## 6. เอกสารทางเทคนิคเพิ่มเติม

- โครงสร้างฐานข้อมูล (IndexedDB & Firestore): [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md)
- คู่มือการเชื่อมต่อ API & Discover Ingestion: [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)
- คู่มือการสร้าง Android Debug & Signed Release APK: [docs/ANDROID_BUILD.md](docs/ANDROID_BUILD.md)
- คู่มือการทดสอบและผลการรัน QA อัตโนมัติ: [docs/TESTING.md](docs/TESTING.md)
- กฎความปลอดภัย Firestore ตัวอย่าง: [docs/firebase/firestore.rules](docs/firebase/firestore.rules)

---

## 7. ข้อจำกัดที่ควรทราบ (Known Limitations)

1. **การสร้างไฟล์ `.apk` ในเครื่องโลคัล:** จำเป็นต้องมี JDK 17 และ Android SDK ติดตั้งในเครื่อง (หากไม่มีในเครื่อง Windows ปัจจุบัน สามารถใช้ GitHub Actions สร้างไฟล์ `.apk` ให้อัตโนมัติบนคลาวด์ได้ฟรี 100%)
2. **ข้อมูลอีเวนต์ขายบัตรและรีวิวร้านอาหารแบบสด:** การดึงสถานที่จริงผ่าน OpenStreetMap Overpass ใช้งานได้ทันทีโดยไม่ต้องใช้คีย์ แต่ข้อมูลอีเวนต์ขายบัตรแบบระบุเวลาจัดงานละเอียดหรือคะแนนรีวิวจาก Google Places ต้องใส่ `TICKETMASTER_API_KEY` / `GOOGLE_PLACES_API_KEY` เพิ่มเติม หากยังไม่ใส่คีย์หรือออฟไลน์ ระบบจะแสดงเฉพาะสถานที่ที่ยืนยันแล้วและลิงก์ปฏิทินทางการโดยไม่สร้างข้อมูลจำลอง
3. **การแจ้งเตือนพื้นหลังบน Android:** เมื่อใช้งานแบบ PWA การแจ้งเตือนลุกเดินทุก 50–60 นาทีจะทำงานขณะเปิดแอปหรือเบราว์เซอร์ทำงานอยู่เบื้องหลัง หากต้องการ Local Notification ระดับระบบปฏิบัติการแนะนำให้ติดตั้งในรูปแบบ Android APK ที่สร้างผ่าน Capacitor
4. **ขอบเขตด้านสุขภาพ:** ข้อมูลผลเลือดและสุขภาพในแอปมีไว้เพื่อติดตามแนวโน้มส่วนบุคคลเท่านั้น ไม่ใช่การวินิจฉัยทางการแพทย์

---

## License

MIT License — ดูรายละเอียดในไฟล์ [LICENSE](LICENSE)
