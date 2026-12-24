/**
 * MyLife 360 — Shared Comprehensive QA Test Suites
 * Runs identically in Node.js (`npm test`) and in Chromium (`tests/browser-test-runner.html`).
 */

import { MyLifeDatabase } from '../src/db.js';
import {
  doesEventOccurOnDate,
  getEventsForDate,
  haversineKm,
  resolveTransitAccessibility,
  calculateWeeklyHealthSummary,
  calculateBusinessKpis,
  toISODate
} from '../src/utils.js';
import {
  normalizeDiscoverItem,
  deduplicateDiscoverItems,
  removeExpiredEvents,
  computeTrendingScore,
  filterAndRankDiscoverItems,
  getVerifiedVenuesCatalog,
  acquireDiscoverDataset
} from '../src/services/discover-engine.js';
import { NotificationService } from '../src/services/notifications.js';
import { isFirebaseConfigured, pushSnapshotToFirestore } from '../src/services/firebase-sync.js';

function assert(cond, message) {
  if (!cond) throw new Error(`Assertion failed: ${message}`);
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message} (expected: ${JSON.stringify(expected)}, actual: ${JSON.stringify(actual)})`);
  }
}

export function getTestCases({ useIndexedDb = false } = {}) {
  return [
    {
      name: '1. Initial Seed & User Profile Context (Bangkok / Samrong / Asoke / 14 schedule blocks)',
      async fn() {
        const db = await MyLifeDatabase.create({ forceMemory: !useIndexedDb });
        if (useIndexedDb) await db.resetToFactoryDefaults();

        const profile = await db.get('meta', 'owner_profile');
        assert(profile !== null, 'Owner profile must exist');
        assertEqual(profile.wakeTime, '08:30', 'Wake time must be 08:30');
        assertEqual(profile.sleepTarget, '00:30', 'Sleep target must be 00:30');
        assertEqual(profile.officeArrival, '10:00', 'Office arrival must be 10:00');
        assertEqual(profile.officeDeparture, '18:30', 'Office departure must be 18:30');
        assertEqual(profile.dailyStepsTarget, 8000, 'Daily steps target must be 8000');
        assertEqual(profile.priorities.length, 5, 'Must include 5 personal priorities');

        const templates = await db.getAll('schedule_templates');
        const weekday = templates.filter((t) => t.templateType === 'weekday');
        const evening = templates.filter((t) => t.templateType === 'evening');
        assertEqual(weekday.length, 14, 'Default working schedule must contain 14 blocks');
        assertEqual(evening.length, 7, 'Evening/weekend activities must cover all 7 days');
      }
    },
    {
      name: '2. Daily Schedule & Local Calendar CRUD + Persistence',
      async fn() {
        const db = await MyLifeDatabase.create({ forceMemory: !useIndexedDb });
        await db.put('calendar_events', {
          id: 'ev_test_crud',
          title: 'Date Night Rooftop Sukhumvit',
          date: '2026-12-25',
          startTime: '19:30',
          endTime: '21:30',
          category: 'partner',
          recurrence: 'none',
          location: 'Asoke'
        });

        const saved = await db.get('calendar_events', 'ev_test_crud');
        assert(saved && saved.title === 'Date Night Rooftop Sukhumvit', 'Event must be persisted');

        saved.location = 'Thong Lo';
        await db.put('calendar_events', saved);
        const updated = await db.get('calendar_events', 'ev_test_crud');
        assertEqual(updated.location, 'Thong Lo', 'Event update must persist');

        await db.delete('calendar_events', 'ev_test_crud');
        const afterDel = await db.get('calendar_events', 'ev_test_crud');
        assertEqual(afterDel, null, 'Deleted event must return null');
      }
    },
    {
      name: '3. Recurring Calendar Events (Daily, Weekdays, Weekly, Monthly & Multi-day Vacation)',
      async fn() {
        const weekdayEmail = {
          id: 'ev_rec_1',
          title: 'Email Session 1',
          date: '2026-12-21', // Monday
          startTime: '11:30',
          recurrence: 'weekdays'
        };
        assertEqual(doesEventOccurOnDate(weekdayEmail, '2026-12-23'), true, 'Wednesday should match weekdays');
        assertEqual(doesEventOccurOnDate(weekdayEmail, '2026-12-26'), false, 'Saturday must not match weekdays');

        const weeklyDateNight = {
          id: 'ev_rec_2',
          title: 'Tuesday Date Night',
          date: '2026-12-22', // Tuesday
          startTime: '19:30',
          recurrence: 'weekly'
        };
        assertEqual(doesEventOccurOnDate(weeklyDateNight, '2026-12-29'), true, 'Next Tuesday must match weekly');
        assertEqual(doesEventOccurOnDate(weeklyDateNight, '2026-12-28'), false, 'Monday must not match Tuesday weekly');

        const vacationSpan = {
          id: 'ev_vac_1',
          title: 'Hua Hin Trip',
          date: '2026-12-26',
          endDate: '2026-12-28',
          recurrence: 'none'
        };
        const sunEvents = getEventsForDate([weekdayEmail, weeklyDateNight, vacationSpan], '2026-12-27');
        assertEqual(sunEvents.length, 1, 'Multi-day vacation must appear on intermediate day');
        assertEqual(sunEvents[0].id, 'ev_vac_1', 'Matched event must be vacation');
      }
    },
    {
      name: '4. Health Data Persistence, Weekly 150-Min Aerobic & 2-Day Strength Calculation',
      async fn() {
        const db = await MyLifeDatabase.create({ forceMemory: !useIndexedDb });
        const labs = await db.getAll('blood_tests');
        const baseline = labs.find((l) => l.id === 'lab_historical_baseline');
        assert(Boolean(baseline), 'Historical blood test baseline must exist');
        assertEqual(baseline.isHistoricalBaseline, true, 'Must explicitly flag historical baseline');
        assertEqual(baseline.totalCholesterol, 272, 'Historical TC must be 272');
        assertEqual(baseline.ldl, 176, 'Historical LDL must be 176');
        assertEqual(baseline.hdl, 95, 'Historical HDL must be 95');
        assertEqual(baseline.triglycerides, 103, 'Historical TG must be 103');

        const workouts = [
          { id: 'w1', date: '2026-12-21', type: 'strength', durationMinutes: 45, completed: true },
          { id: 'w2', date: '2026-12-23', type: 'aerobic', durationMinutes: 80, completed: true },
          { id: 'w3', date: '2026-12-24', type: 'strength', durationMinutes: 50, completed: true },
          { id: 'w4', date: '2026-12-26', type: 'aerobic', durationMinutes: 75, completed: true }
        ];
        const metrics = [
          { id: 'm1', date: '2026-12-21', steps: 8500, sleepHours: 7.5 },
          { id: 'm2', date: '2026-12-22', steps: 9100, sleepHours: 8.0 },
          { id: 'm3', date: '2026-12-23', steps: 6400, sleepHours: 7.0 }
        ];

        const summary = calculateWeeklyHealthSummary(workouts, metrics, '2026-12-23');
        assertEqual(summary.aerobicMinutes, 155, 'Aerobic minutes must equal 155 (>=150 target)');
        assertEqual(summary.strengthDays, 2, 'Strength days must equal 2');
        assertEqual(summary.daysMetSteps, 2, 'Days >=8000 steps must equal 2');
        assertEqual(summary.avgSteps, 8000, 'Average steps must equal 8000');
      }
    },
    {
      name: '5. ATL Recovery Business KPI Calculations & Anti-Fabrication Verification',
      async fn() {
        const emptyKpi = calculateBusinessKpis({ leads: [], tasks: [], financials: [], reviews: [] });
        assertEqual(emptyKpi.hasLeadData, false, 'Empty database must not fabricate lead KPIs');
        assertEqual(emptyKpi.adminPct, null, 'Admin % must be null before real leads exist');
        assertEqual(emptyKpi.totalRevenue, 0, 'Initial recorded revenue must be 0');

        const leads = [
          { id: 'l1', handledBy: 'admin1', stage: 'quoted', quoteSent: true, followUpCompleted: true },
          { id: 'l2', handledBy: 'admin2', stage: 'completed', quoteSent: true, followUpCompleted: true },
          { id: 'l3', handledBy: 'admin1', stage: 'in_recovery', quoteSent: true, followUpCompleted: true },
          { id: 'l4', handledBy: 'ceo', stage: 'quoted', quoteSent: true, followUpCompleted: false }
        ];
        const tasks = [
          { id: 't1', priority: 'critical', assignee: 'unassigned', status: 'todo' },
          { id: 't2', priority: 'critical', assignee: 'emp_mgr_1', status: 'todo' },
          { id: 't3', priority: 'critical', assignee: 'unassigned', status: 'done' }
        ];
        const financials = [
          { id: 'f1', month: '2026-12', casesCount: 150, revenueThb: 750000, googleAdsSpendThb: 35000, operatingCostThb: 165000 }
        ];
        const reviews = [{ id: 'r1', weekStart: toISODate() }];

        const kpi = calculateBusinessKpis({ leads, tasks, financials, reviews });
        assertEqual(kpi.adminPct, 75, 'Admin handled 3 of 4 leads = 75%');
        assertEqual(kpi.ceoPct, 25, 'CEO handled 1 of 4 leads = 25%');
        assertEqual(kpi.quoteFollowUpPct, 75, '3 of 4 quoted leads followed up = 75%');
        assertEqual(kpi.conversionPct, 50, '2 of 4 quoted leads won = 50%');
        assertEqual(kpi.unassignedCriticalTasks, 1, 'Only 1 open unassigned critical task');
        assertEqual(kpi.netProfit, 550000, 'Net profit = 750000 - 35000 - 165000 = 550000');
        assertEqual(kpi.avgRevenuePerCase, 5000, 'Average revenue per case = 5000');
        assertEqual(kpi.weeklyReviewDone, true, 'Weekly CEO Review must register true');
      }
    },
    {
      name: '6. Discover Filters, Search, Deduplication, Event Expiration & Trending Ranking',
      async fn() {
        const rawItems = [
          normalizeDiscoverItem({
            id: 'ev_past',
            kind: 'event',
            name: 'Past Exhibition',
            categories: ['Exhibitions'],
            area: 'asoke',
            lat: 13.7235,
            lng: 100.5593,
            eventStartDate: '2026-11-01',
            eventEndDate: '2026-11-05',
            source: 'Test Official',
            verificationStatus: 'verified_api'
          }),
          normalizeDiscoverItem({
            id: 'ev_today',
            kind: 'event',
            name: 'Bangkok Tech Workshop Today',
            categories: ['Workshops', 'Networking Events'],
            area: 'sukhumvit',
            lat: 13.6863,
            lng: 100.6110,
            eventStartDate: '2026-12-23',
            eventEndDate: '2026-12-23',
            officialWebsite: 'https://example.com/workshop',
            source: 'Test Official',
            verificationStatus: 'verified_api'
          }),
          normalizeDiscoverItem({
            id: 'dup_1',
            kind: 'place',
            name: 'Asoke Specialty Cafe',
            categories: ['Cafe'],
            area: 'asoke',
            lat: 13.73701,
            lng: 100.56041,
            openingHours: '08:00-18:00',
            source: 'OSM',
            verificationStatus: 'verified_osm'
          }),
          normalizeDiscoverItem({
            id: 'dup_2',
            kind: 'place',
            name: 'Asoke Specialty Cafe',
            categories: ['New Cafe'],
            area: 'asoke',
            lat: 13.73704,
            lng: 100.56044,
            openingHours: '08:00-18:00',
            rating: 4.8,
            ratingCount: 320,
            source: 'Google Places',
            verificationStatus: 'verified_api'
          })
        ];

        const deduped = deduplicateDiscoverItems(rawItems);
        assertEqual(deduped.length, 3, 'Duplicate cafe at same coordinates must merge into 1 record');
        const mergedCafe = deduped.find((x) => x.name === 'Asoke Specialty Cafe');
        assert(mergedCafe.categories.includes('Cafe') && mergedCafe.categories.includes('New Cafe'), 'Categories must merge');
        assertEqual(mergedCafe.verificationStatus, 'verified_api', 'Higher verification tier must win');

        const activeOnly = removeExpiredEvents(deduped, '2026-12-23');
        assertEqual(activeOnly.length, 2, 'Expired November event must be removed');

        const todayWorkshops = filterAndRankDiscoverItems(activeOnly, {
          category: 'Workshops',
          timeFilter: 'today',
          todayIso: '2026-12-23'
        });
        assertEqual(todayWorkshops.length, 1, 'Time=today + Category=Workshops must return 1 live workshop');

        const searchCafe = filterAndRankDiscoverItems(activeOnly, {
          query: 'specialty',
          locationFilter: 'asoke',
          todayIso: '2026-12-23'
        });
        assertEqual(searchCafe.length, 1, 'Keyword + Asoke area filter must match cafe');
        assert(computeTrendingScore(mergedCafe, { todayIso: '2026-12-23' }) > 30, 'Verified rated place must earn positive trending score');
      }
    },
    {
      name: '7. Discover Verified Venues & Favorite / Date-Night Persistence',
      async fn() {
        const venues = getVerifiedVenuesCatalog();
        assert(venues.length >= 9, 'All required Bangkok venues (TDP, Cloud 11, BITEC, QSNCC, CentralWorld, Paragon, Seacon, Lumphini, IMPACT) must be present');

        const db = await MyLifeDatabase.create({ forceMemory: !useIndexedDb });
        await db.put('discover_saved', {
          id: 'sav_test_1',
          itemId: 'venue_rivercity',
          name: 'River City Bangkok',
          collection: 'date_night',
          plannedDate: '2026-12-29',
          completed: false
        });
        const allSaved = await db.getAll('discover_saved');
        assert(allSaved.some((s) => s.id === 'sav_test_1' && s.collection === 'date_night'), 'Date-night plan must persist');
        await db.delete('discover_saved', 'sav_test_1');
      }
    },
    {
      name: '8. GPS Distance & Bangkok BTS/MRT Transit Accessibility Resolver',
      async fn() {
        // Distance between Samrong (13.6453, 100.5960) and Asoke (13.7367, 100.5608)
        const dist = haversineKm(13.6453, 100.5960, 13.7367, 100.5608);
        assert(dist > 9.5 && dist < 12.5, `Samrong to Asoke straight-line distance should be ~10.8 km, got ${dist}`);

        const transitAsoke = resolveTransitAccessibility(13.7368, 100.5606);
        assert(transitAsoke.nearestStation.includes('อโศก'), 'Exchange Tower coordinates must resolve to BTS Asoke / MRT Sukhumvit');
        assert(transitAsoke.distanceKm < 0.3, 'Exchange Tower must be within walking distance of BTS Asoke');
      }
    },
    {
      name: '9. Backup Export / Import Integrity & Secret Stripping Security',
      async fn() {
        const db = await MyLifeDatabase.create({ forceMemory: true });
        await db.put('meta', {
          id: 'integration_settings',
          googlePlacesApiKey: 'TEST_SECRET_KEY_DO_NOT_EXPORT',
          firebaseProjectId: 'proj-1',
          firebaseApiKey: 'FB_SECRET_DO_NOT_EXPORT'
        });
        await db.put('tasks', { id: 'task_sec_1', title: 'Review Q1 Strategy', done: false });

        const exported = await db.exportBackupPayload({ includeApiSecrets: false });
        const exportedSettings = exported.stores.meta.find((m) => m.id === 'integration_settings');
        assertEqual(exportedSettings.googlePlacesApiKey, '', 'Export must strip Google API secret');
        assertEqual(exportedSettings.firebaseApiKey, '', 'Export must strip Firebase API secret');

        const db2 = await MyLifeDatabase.create({ forceMemory: true });
        await db2.importBackupPayload(exported);
        const importedTask = await db2.get('tasks', 'task_sec_1');
        assert(importedTask && importedTask.title === 'Review Q1 Strategy', 'Backup import must restore user data');
      }
    },
    {
      name: '10. Offline & Unconfigured API Error Handling (No Fake Success)',
      async fn() {
        assertEqual(isFirebaseConfigured({}), false, 'Unconfigured Firebase must return false');
        const db = await MyLifeDatabase.create({ forceMemory: true });
        let threw = false;
        try {
          await pushSnapshotToFirestore(db, {});
        } catch {
          threw = true;
        }
        assertEqual(threw, true, 'Firestore sync without credentials must throw a clear error, never fake success');

        const dataset = await acquireDiscoverDataset(db, { forceLiveFetch: false });
        assert(Array.isArray(dataset.items) && dataset.items.length >= 9, 'Offline Discover must load verified venues cleanly without crashing');

        const notif = new NotificationService();
        await notif.startSedentaryReminder(55, '19:30');
        assertEqual(notif.isSedentaryTimerRunning(), true, 'Sedentary reminder timer must start');
        notif.stopSedentaryReminder();
        assertEqual(notif.isSedentaryTimerRunning(), false, 'Sedentary reminder timer must stop cleanly');
      }
    }
  ];
}
