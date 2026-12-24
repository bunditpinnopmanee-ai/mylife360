# MyLife 360 — API Integration Documentation

MyLife 360 follows a **strict truthfulness & zero-fabrication architecture**. No API keys are hardcoded in public source files, and no simulated API responses or fake events are ever generated.

---

## 1. Live Discover Data Sources

### 1.1 OpenStreetMap Overpass API (Enabled Out-of-the-Box, Keyless)
- **Endpoint:** `https://overpass-api.de/api/interpreter`
- **Purpose:** Fetches real, verified restaurants, cafes, galleries, museums, arts centers, and parks across Bangkok & Greater Bangkok (`Asoke`, `Samrong`, `Sukhumvit`, `Bang Na`, `Srinakarin`, `Central Bangkok`, or user's live GPS radius).
- **Attribution & Verification:** Items are tagged with `verificationStatus: "verified_osm"`, exact OSM element ID (`node/...` or `way/...`), and ISO `lastVerifiedAt` timestamp.

### 1.2 Google Places API (New) — Optional Authorized Connector
- **Endpoint:** `POST https://places.googleapis.com/v1/places:searchText`
- **Required Credential:** `GOOGLE_PLACES_API_KEY`
- **How to Enable:**
  1. Open Google Cloud Console → Enable **Places API (New)**.
  2. Create an API key restricted to `Places API (New)` (and your domain / Android package `com.mylife360.personal`).
  3. Enter the key in **MyLife 360 → ตั้งค่า (Settings) → Google Places API Key** (stored locally on device) or pass `GOOGLE_PLACES_API_KEY` as a GitHub Actions Secret for scheduled feed ingestion.
- **Fields Used:** `displayName`, `formattedAddress`, `location`, `rating`, `userRatingCount`, `priceLevel`, `websiteUri`, `googleMapsUri`, `regularOpeningHours`, `types`.

### 1.3 Ticketmaster Discovery API — Optional Live Events Connector
- **Endpoint:** `GET https://app.ticketmaster.com/discovery/v2/events.json?city=Bangkok&countryCode=TH`
- **Required Credential:** `TICKETMASTER_API_KEY`
- **How to Enable:**
  1. Register a free developer key at `https://developer.ticketmaster.com/`.
  2. Enter the key in **Settings → Ticketmaster Discovery API Key** or configure `TICKETMASTER_API_KEY` in GitHub Secrets for `.github/workflows/discover-ingest.yml`.

### 1.4 Scheduled Ingestion Pipeline (`scripts/ingest-discover.js`)
- Runs via `npm run ingest:discover` or daily at 06:00 Bangkok time via `.github/workflows/discover-ingest.yml`.
- Performs:
  1. Multi-source acquisition (Overpass + Google Places + Ticketmaster)
  2. Normalization (`normalizeDiscoverItem`)
  3. Coordinate + name deduplication (`deduplicateDiscoverItems`)
  4. Past event expiration (`removeExpiredEvents`)
  5. Writes clean JSON to `data/discover-feed.json`

---

## 2. Optional Firebase Cloud Backup (Firestore REST v1)

- **Endpoint:** `https://firestore.googleapis.com/v1/projects/{FIREBASE_PROJECT_ID}/databases/(default)/documents/mylife360_backups/owner_primary`
- **Required Credentials:**
  - `FIREBASE_PROJECT_ID`
  - `FIREBASE_API_KEY`
  - `FIREBASE_AUTH_TOKEN` (when using authenticated security rules from `docs/firebase/firestore.rules`)
- **Behavior when unconfigured:** Cloud sync buttons remain disabled with a clear status label (`โหมด Local-First`); the app never fakes a cloud sync.

---

## 3. Error & Offline Handling
- If the device is offline or an external API returns an HTTP/rate-limit error, `acquireDiscoverDataset` catches the error, surfaces the exact diagnostic message in the Discover status banner, and falls back to locally cached verified records and the Verified Bangkok Venue Directory without fabricating results.
