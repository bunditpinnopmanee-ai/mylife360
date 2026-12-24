# MyLife 360 — Database Schema Documentation

MyLife 360 uses an **Offline-First Structured IndexedDB Database** (`mylife360_db`, Schema Version `2`) as its primary local persistence engine on Android (Capacitor WebView) and PWA, with optional cloud backup synchronization to **Firebase Firestore**.

---

## 1. Local IndexedDB Object Stores (`mylife360_db` v2)

All object stores use `keyPath: "id"`.

### 1.1 `meta`
Stores singleton configuration documents:
- `owner_profile`: Personal context (`homeArea`, `homeCoords`, `workplace`, `workplaceCoords`, `commuteMinutes`, `wakeTime`, `sleepTarget`, `officeArrival`, `officeDeparture`, `dailyStepsTarget`, `weeklyAerobicMinutesTarget`, `weeklyStrengthDaysTarget`, `waterTargetGlasses`, `sedentaryBreakMinutes`, `exerciseReminderTime`, `priorities[]`).
- `business_config`: ATL Recovery company configuration, 10 service lines, team structure (Admin × 2, Technician × 1, Manager × 1), historical reference baseline, and target KPIs.
- `scorecard_state`: Weekly Life Scorecard dimension definitions (`targets[]`) and `weeklyScores` keyed by Monday ISO date (`YYYY-MM-DD`).
- `workout_program`: Weekly workout templates (Monday Strength A, Wednesday Cardio, Thursday Strength B, Saturday Cardio).
- `integration_settings`: Device-local API credentials (`googlePlacesApiKey`, `ticketmasterApiKey`, `firebaseProjectId`, `firebaseApiKey`, `firebaseAuthToken`, `lastCloudSyncAt`). **Stripped automatically during standard JSON backup export.**
- `system_init`: Schema initialization flag and timestamp.

### 1.2 `schedule_templates`
Customizable daily and evening routine blocks:
| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique block ID |
| `templateType` | `'weekday' \| 'evening'` | Standard workday block or evening/weekend day plan |
| `dayOfWeek` | `number?` | `0` (Sun) – `6` (Sat) for evening/weekend templates |
| `startTime` | `string` | `HH:mm` (24-hour) |
| `endTime` | `string` | `HH:mm` (24-hour) |
| `title` | `string` | Activity name |
| `category` | `string` | `work`, `email`, `business`, `health`, `exercise`, `partner`, `social`, `hobby`, `personal`, `commute` |
| `notes` | `string?` | Optional details |

### 1.3 `calendar_events` (Index: `by_date` on `date`)
Internal Local Calendar events (no Google Calendar dependency):
| Field | Type | Description |
|---|---|---|
| `id` | `string` | Primary key |
| `title` | `string` | Appointment title |
| `date` | `string` | Start date (`YYYY-MM-DD`) |
| `endDate` | `string?` | Optional multi-day end date (`YYYY-MM-DD`) |
| `startTime` | `string` | `HH:mm` |
| `endTime` | `string` | `HH:mm` |
| `location` | `string` | Venue or area |
| `category` | `string` | Event category |
| `recurrence` | `'none' \| 'daily' \| 'weekdays' \| 'weekly' \| 'monthly'` | Recurrence rule |
| `reminder` | `boolean` | Notification toggle |
| `notes` | `string` | Free-text description / URL |

### 1.4 `tasks` & `vacations`
- `tasks`: `{ id, title, category, dueDate, priority: 'high'|'normal'|'low', done: boolean, createdAt }`
- `vacations`: `{ id, calEventId, title, companion, startDate, endDate, budgetThb, notes }` (auto-linked to `calendar_events`)

### 1.5 Health Stores
- `health_metrics` (Index: `by_date`): `{ id, date, weightKg, waistInches, steps, sleepHours, waterGlasses, systolic, diastolic, pulse, updatedAt }`
- `workouts` (Index: `by_date`): `{ id, date, title, type: 'aerobic'|'strength'|'mixed', durationMinutes, location, notes, completed }`
- `blood_tests` (Index: `by_testDate`): `{ id, testDate, isHistoricalBaseline: boolean, totalCholesterol, ldl, hdl, triglycerides, notes, updatedAt }`
- `meals` (Index: `by_date`): `{ id, date, slot, tag, description, createdAt }`

### 1.6 Business (ATL Recovery) Stores
- `business_goals`: `{ id, phase, title, targetMetric, progressPct, status }`
- `business_checklist`: `{ id, category, title, done }`
- `business_tasks`: `{ id, title, assignee, priority: 'critical'|'high'|'normal', dueDate, status: 'todo'|'done', createdAt }`
- `business_leads` (Index: `by_stage`): `{ id, customer, service, channel, handledBy, stage, quoteSent, estimatedThb, followUpDate, followUpCompleted, createdAt }`
- `business_financials`: `{ id, month, targetRevenueThb, casesCount, revenueThb, googleAdsSpendThb, operatingCostThb, updatedAt }`
- `business_reviews`: `{ id, weekStart, focus, notes, completedAt }`

### 1.7 Discover Stores
- `discover_cache`: Normalized live places/events fetched from Overpass, Google Places, Ticketmaster, or scheduled feed (`{ id, kind, name, categories[], area, areaLabel, lat, lng, openingHours, eventStartDate, eventEndDate, priceEstimate, officialWebsite, bookingUrl, rating, ratingCount, source, lastVerifiedAt, verificationStatus }`).
- `discover_saved`: User personalization items (`{ id, itemId, name, areaLabel, officialWebsite, categories[], collection: 'favorite'|'date_night'|'group_outing'|'family_activity'|'completed_log', plannedDate, planNotes, completed, savedAt }`).

---

## 2. Optional Cloud Firestore Schema

Collection: `mylife360_backups`  
Document ID: `owner_primary`
- `schema`: `"mylife360_backup_v2"`
- `version`: `"2.0.0"`
- `exportedAt`: ISO-8601 timestamp
- `payloadJson`: Serialized JSON snapshot (API secrets excluded)

See [firestore.rules](firebase/firestore.rules) for single-owner authenticated access control rules.
