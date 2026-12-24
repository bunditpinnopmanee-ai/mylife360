/**
 * MyLife 360 — Scheduled Discover Live Data Ingestion Script
 * Queries real Bangkok places/events from Overpass API and optional Google Places / Ticketmaster APIs,
 * normalizes, deduplicates, removes expired events, and writes `data/discover-feed.json`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  fetchLiveOverpassBangkok,
  fetchGooglePlacesLive,
  fetchTicketmasterBangkokEvents,
  deduplicateDiscoverItems,
  removeExpiredEvents
} from '../src/services/discover-engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, '..', 'data', 'discover-feed.json');

async function runIngestion() {
  const collected = [];
  const areas = ['asoke', 'samrong', 'sukhumvit', 'bangna', 'srinakarin', 'bangkok'];

  for (const area of areas) {
    try {
      const osm = await fetchLiveOverpassBangkok({
        areaSlug: area,
        endpoint: process.env.OVERPASS_API_URL || 'https://overpass-api.de/api/interpreter'
      });
      collected.push(...osm);
      console.log(`[Overpass] ${area}: fetched ${osm.length} verified places`);
    } catch (err) {
      console.warn(`[Overpass] ${area} skipped: ${err.message}`);
    }
  }

  if (process.env.GOOGLE_PLACES_API_KEY) {
    try {
      const gp = await fetchGooglePlacesLive({
        apiKey: process.env.GOOGLE_PLACES_API_KEY,
        areaSlug: 'bangkok'
      });
      collected.push(...gp);
      console.log(`[Google Places] fetched ${gp.length} places`);
    } catch (err) {
      console.warn(`[Google Places] error: ${err.message}`);
    }
  }

  if (process.env.TICKETMASTER_API_KEY) {
    try {
      const tm = await fetchTicketmasterBangkokEvents({
        apiKey: process.env.TICKETMASTER_API_KEY
      });
      collected.push(...tm);
      console.log(`[Ticketmaster] fetched ${tm.length} upcoming Bangkok events`);
    } catch (err) {
      console.warn(`[Ticketmaster] error: ${err.message}`);
    }
  }

  const normalized = removeExpiredEvents(deduplicateDiscoverItems(collected));
  const payload = {
    schema: 'mylife360_discover_feed_v1',
    generatedAt: new Date().toISOString(),
    status: normalized.length > 0 ? 'live_ingested' : 'empty_live_response',
    itemCount: normalized.length,
    items: normalized
  };

  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
  console.log(`Wrote ${normalized.length} verified Bangkok items to data/discover-feed.json`);
}

runIngestion().catch((err) => {
  console.error('Discover ingestion failed:', err);
  process.exit(1);
});
