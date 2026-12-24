# MyLife 360 — Quality Assurance & Test Results

## 1. How to Run Automated Tests

### 1.1 CLI / CI Test Runner (Node.js 20+)
```bash
npm run lint
npm test
```
- `npm run lint` (`scripts/lint-and-validate.js`): Validates all JSON configuration files, verifies every Service Worker precache asset exists on disk, checks ES module syntax, and scans for accidental hardcoded API keys or private keys.
- `npm test` (`tests/core.test.js`): Runs all 10 unit and integration test suites using Node's native `node:test` runner.

### 1.2 Browser & Real IndexedDB Test Runner
Start any local static HTTP server (e.g. `npm start` on port `4173`) and open:
```text
http://127.0.0.1:4173/tests/browser-test-runner.html
```
This executes all 10 test suites against **real Chromium IndexedDB persistence**.

---

## 2. Executed Verification & Test Results

### 2.1 Static Analysis & Import Integrity
- JSON schema validation (`package.json`, `capacitor.config.json`, `manifest.webmanifest`, `data/discover-feed.json`, `docs/firebase/firestore.indexes.json`): **PASS**
- Service Worker (`sw.js`) precache asset verification (22 files): **PASS**
- ES module relative import resolution & secret leak scan across `src/`, `scripts/`, `tests/`: **PASS (0 errors, 0 hardcoded secrets)**

### 2.2 Automated IndexedDB & Core Logic Suites (`10 / 10 PASS`)
Executed in Chromium against live IndexedDB (`mylife360_db` v2):

| # | Test Suite | Coverage | Result |
|---|---|---|---|
| 1 | Initial Seed & User Profile Context | Bangkok / Samrong / Asoke profile, 08:30 wake, 00:30 sleep, 10:00–18:30 office, 8,000 steps, 5 priorities, 14 weekday blocks, 7 evening blocks | **PASS** |
| 2 | Daily Schedule & Local Calendar CRUD | Create, read, update, delete calendar appointments in IndexedDB | **PASS** |
| 3 | Recurring Calendar Events | `weekdays`, `weekly`, `monthly`, and multi-day vacation spans materializing on target dates | **PASS** |
| 4 | Health Persistence & Weekly Targets | Historical lipid baseline (`TC 272`, `LDL 176`, `HDL 95`, `TG 103` flagged `isHistoricalBaseline: true`), weekly ≥150-min aerobic & ≥2-day strength calculation | **PASS** |
| 5 | ATL Recovery Business KPI Math | Unfabricated zero/null initial state, Admin % (`≥70%`), CEO % (`≤25–30%`), Quotation follow-up % (`≥95%`), Unassigned Critical Tasks (`0`), Net Profit, Avg Revenue/Case, ROAS, Weekly CEO Review | **PASS** |
| 6 | Discover Filters, Dedup & Trending | Duplicate merging across sources, expired event removal, category/time/location/keyword filters, transparent Trending Score | **PASS** |
| 7 | Verified Bangkok Venues & Personalization | All required Bangkok venues present; Favorite & Date-Night plan IndexedDB persistence | **PASS** |
| 8 | GPS Haversine & BTS/MRT Transit Resolver | Samrong ⇄ Asoke distance (~10.8 km) and Exchange Tower proximity to BTS Asoke / MRT Sukhumvit | **PASS** |
| 9 | Backup Export/Import & Secret Stripping | Full store round-trip restore while stripping `googlePlacesApiKey` & `firebaseApiKey` from exported JSON | **PASS** |
| 10 | Offline & API Error Handling | Unconfigured Firestore sync throws clear error (no fake success); offline Discover loads verified venues cleanly; sedentary reminder timer start/stop lifecycle | **PASS** |

### 2.3 End-to-End Interactive UI Verification (Chromium)
- **Home (`Daily Compass`):** Verified live Thai date, Samrong ⇄ Asoke commute summary, dynamic stat cards updating from My Life / Health / Business entries, and 5 personal priorities (`0` console errors).
- **My Life & Local Calendar:** Verified switching across **Daily, Weekly, and Monthly** views, adding appointments (`Date Night สุขุมวิท`), adding Task Checklist items (`เตรียมประชุมทีม ATL`), Vacation Planner sync, and Weekly Life Scorecard.
- **Health:** Verified `+1 แก้ว` water & `+1,000 ก้าว` quick actions, logging workouts from the 4-day Condominium Gym program, and rendering the SVG Cholesterol trend chart with the non-diagnostic disclaimer.
- **Business (`ATL Recovery`):** Verified strict separation between historical baseline (`~150 cases/mo`, `~5,000 THB`, `~35,000 THB Ads`) and actual recorded data; tested adding real leads, marking quotation follow-up complete, and calculating monthly Net Profit & Google Ads ROAS.
- **Discover:** Verified interactive Bangkok vector map with BTS Sukhumvit corridor & venue pins, location/category/time filters, Favorite & Date-Night planning, Local Calendar integration, and graceful API error reporting when external Overpass servers are unreachable/502 without fabricating events.
