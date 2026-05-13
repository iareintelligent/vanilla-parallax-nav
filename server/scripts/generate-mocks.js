#!/usr/bin/env node
// Generates dashboard/data/{media,sightings,jobs,weather}.json from species + locations.
// Deterministic via a seeded PRNG so re-runs produce identical files.

const fs = require('node:fs');
const path = require('node:path');
const SunCalc = require('suncalc');

const ROOT = path.resolve(__dirname, '..', '..');
const DATA = path.join(ROOT, 'dashboard', 'data');

const species   = JSON.parse(fs.readFileSync(path.join(DATA, 'species.json'),   'utf8')).items;
const locations = JSON.parse(fs.readFileSync(path.join(DATA, 'locations.json'), 'utf8')).items;

// --- Deterministic PRNG (mulberry32) ----------------------------------------
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(0xC0FFEE);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const between = (a, b) => a + rand() * (b - a);
const id = (prefix, n, width = 5) => prefix + String(n).padStart(width, '0');

// --- Conditions -> weather/sun synthesis ------------------------------------
const CONDITIONS = [
  { c: 'clear',          cloud: [0, 15],  temp: [14, 26], hum: [35, 60], precip: [0, 0],  wind: [3, 12] },
  { c: 'partly_cloudy',  cloud: [20, 55], temp: [12, 24], hum: [45, 75], precip: [0, 0],  wind: [4, 14] },
  { c: 'overcast',       cloud: [70, 100],temp: [10, 19], hum: [60, 90], precip: [0, 1],  wind: [5, 18] },
  { c: 'rain',           cloud: [80, 100],temp: [9, 17],  hum: [80, 98], precip: [1, 8],  wind: [6, 22] },
  { c: 'fog',            cloud: [60, 100],temp: [8, 14],  hum: [90, 100],precip: [0, 1],  wind: [0, 6] }
];

function synthWeather(at) {
  const cond = pick(CONDITIONS);
  return {
    at,
    temp_c:          +between(cond.temp[0], cond.temp[1]).toFixed(1),
    humidity_pct:    Math.round(between(cond.hum[0], cond.hum[1])),
    cloud_cover_pct: Math.round(between(cond.cloud[0], cond.cloud[1])),
    precip_mm:       +between(cond.precip[0], cond.precip[1]).toFixed(2),
    wind_kph:        +between(cond.wind[0], cond.wind[1]).toFixed(1),
    condition:       cond.c
  };
}

function pickPhase(date, t) {
  const ms = date.getTime();
  if (ms < t.dawn.getTime() || ms > t.dusk.getTime())            return 'night';
  if (ms < t.sunriseEnd.getTime())                                return 'dawn';
  if (ms < t.goldenHourEnd.getTime())                             return 'golden_am';
  if (ms < t.goldenHour.getTime())                                return 'midday';
  if (ms < t.sunsetStart.getTime())                               return 'golden_pm';
  return 'dusk';
}

function synthSun(lat, lon, at) {
  const d = new Date(at);
  const pos   = SunCalc.getPosition(d, lat, lon);
  const times = SunCalc.getTimes(d, lat, lon);
  return {
    at,
    azimuth_deg:  +(((pos.azimuth * 180 / Math.PI) + 180 + 360) % 360).toFixed(2),
    altitude_deg: +(pos.altitude * 180 / Math.PI).toFixed(2),
    phase:        pickPhase(d, times),
    golden_hour_am: { start: times.sunriseEnd.toISOString(),  end: times.goldenHourEnd.toISOString() },
    golden_hour_pm: { start: times.goldenHour.toISOString(),  end: times.sunsetStart.toISOString() }
  };
}

const CANOPY = { open: 0, sparse: 1, dappled: 2, closed: 3 };
const clamp01 = (x) => Math.max(0, Math.min(1, x));
function computeShade(sun, loc) {
  const solar = clamp01(Math.sin(Math.max(sun.altitude_deg, 0) * Math.PI / 180));
  const aspectDelta = Math.abs(((sun.azimuth_deg - (loc.terrain_aspect_deg ?? 180) + 540) % 360) - 180);
  const aspectFactor = (180 - aspectDelta) / 180;
  const slopeFactor  = 1 - ((loc.terrain_slope_deg ?? 0) / 90) * (1 - aspectFactor);
  const canopyAtten  = (CANOPY[loc.canopy_hint ?? 'open']) * 0.28;
  const light = clamp01(solar * slopeFactor * (1 - canopyAtten));
  return Math.round((1 - light) * 4);
}

// --- Build sightings, media, jobs --------------------------------------------
const media     = [];
const sightings = [];
const jobs      = [];

// Spread sightings across a 14-month window ending ~today.
const NOW = new Date('2026-05-13T18:00:00Z').getTime();
const SPAN_DAYS = 14 * 30;

let mediaCounter = 0;
let sightingCounter = 0;
let jobCounter = 0;

function newMedia(at, location, kind) {
  mediaCounter += 1;
  const mid = id('med_', mediaCounter);
  const ext = kind === 'video_slice' ? 'mp4' : 'png';
  const jobId = currentJobId;
  const m = {
    id: mid,
    kind,
    uri:       `tile://${mid}?palette=${location.canopy_hint}&seed=${mediaCounter}.${ext === 'mp4' ? 'v' : 's'}`,
    thumb_uri: `tile://${mid}?palette=${location.canopy_hint}&seed=${mediaCounter}.t`,
    captured_at: at,
    location,
    job_id: jobId
  };
  if (kind === 'video_slice') m.duration_s = +between(2, 9).toFixed(1);
  media.push(m);
  return m;
}

function newSighting(species, media, at) {
  sightingCounter += 1;
  const sid = id('sig_', sightingCounter);
  const sun = synthSun(media.location.lat, media.location.lon, at);
  const weather = synthWeather(at);
  return {
    id: sid,
    species_id: species.id,
    media_id: media.id,
    detected_at: at,
    location: media.location,
    detection: {
      species_id: species.id,
      confidence: +between(0.72, 0.98).toFixed(3),
      bbox: [
        +between(0.05, 0.45).toFixed(3),
        +between(0.05, 0.45).toFixed(3),
        +between(0.15, 0.45).toFixed(3),
        +between(0.15, 0.45).toFixed(3)
      ]
    },
    weather,
    sun,
    computed_shade_level: computeShade(sun, media.location)
  };
}

let currentJobId = null;

// One job per "session" — a session has 1–4 media assets, each producing 1–3 sightings.
const SESSIONS = 16;
for (let i = 0; i < SESSIONS; i++) {
  const daysAgo = Math.floor(rand() * SPAN_DAYS);
  const hour    = 6 + Math.floor(rand() * 13);          // 06:00 .. 19:00 capture window
  const minute  = Math.floor(rand() * 60);
  const baseMs  = NOW - daysAgo * 86400_000;
  const base    = new Date(baseMs);
  base.setUTCHours(hour, minute, 0, 0);

  jobCounter += 1;
  const jid = id('job_', jobCounter);
  currentJobId = jid;
  const location = pick(locations);

  const mediaCount = 1 + Math.floor(rand() * 4);
  const sessionMedia = [];
  for (let k = 0; k < mediaCount; k++) {
    const offsetS = k * (30 + Math.floor(rand() * 240));
    const at = new Date(base.getTime() + offsetS * 1000).toISOString();
    const kind = rand() < 0.35 ? 'video_slice' : 'screenshot';
    sessionMedia.push(newMedia(at, location, kind));
  }

  const sessionSightingIds = [];
  // Bias species choice by current calendar match (bloom_window) when applicable.
  const doy = Math.floor((base.getTime() - Date.UTC(base.getUTCFullYear(), 0, 0)) / 86400_000);
  const inWindow = species.filter((s) => {
    if (!s.bloom_window) return true;
    const { start_doy, end_doy } = s.bloom_window;
    return doy >= start_doy && doy <= end_doy;
  });
  const pool = inWindow.length >= 3 ? inWindow : species;

  for (const m of sessionMedia) {
    const detections = 1 + Math.floor(rand() * 3);
    const seen = new Set();
    for (let d = 0; d < detections; d++) {
      let s = pick(pool);
      // Avoid duplicating species in same frame too aggressively.
      let tries = 0;
      while (seen.has(s.id) && tries < 5) { s = pick(pool); tries++; }
      seen.add(s.id);
      const detectedAt = new Date(new Date(m.captured_at).getTime() + d * 500).toISOString();
      const sig = newSighting(s, m, detectedAt);
      sightings.push(sig);
      sessionSightingIds.push(sig.id);
    }
  }

  const submittedAt = new Date(base.getTime() - 60_000).toISOString();
  const finishedAt  = new Date(base.getTime() + sessionMedia.length * 60_000).toISOString();
  jobs.push({
    id: jid,
    status: 'done',
    submitted_at: submittedAt,
    started_at: new Date(base.getTime() - 30_000).toISOString(),
    finished_at: finishedAt,
    source_media_ids: sessionMedia.map((m) => m.id),
    produced_sighting_ids: sessionSightingIds,
    progress_pct: 100
  });
}

// Append a couple of "live" jobs (queued / running) for the live feed panel.
const liveBase = NOW - 120_000;
for (let i = 0; i < 2; i++) {
  jobCounter += 1;
  const jid = id('job_', jobCounter);
  currentJobId = jid;
  const location = pick(locations);
  const at = new Date(liveBase + i * 45_000).toISOString();
  const m1 = newMedia(at, location, 'screenshot');
  const m2 = newMedia(new Date(liveBase + i * 45_000 + 8000).toISOString(), location, 'video_slice');
  jobs.push({
    id: jid,
    status: i === 0 ? 'running' : 'queued',
    submitted_at: new Date(liveBase + i * 45_000 - 5_000).toISOString(),
    started_at: i === 0 ? new Date(liveBase + i * 45_000).toISOString() : undefined,
    source_media_ids: [m1.id, m2.id],
    progress_pct: i === 0 ? 42 : 0
  });
}

// Ensure every species has at least one sighting — pads thin pools so the dex feels populated.
const seenSpecies = new Set(sightings.map((s) => s.species_id));
for (const sp of species) {
  if (seenSpecies.has(sp.id)) continue;
  jobCounter += 1;
  const jid = id('job_', jobCounter);
  currentJobId = jid;
  const location = pick(locations);
  const daysAgo = Math.floor(rand() * SPAN_DAYS);
  const hour    = 8 + Math.floor(rand() * 10);
  const base = new Date(NOW - daysAgo * 86400_000);
  base.setUTCHours(hour, Math.floor(rand() * 60), 0, 0);
  const at = base.toISOString();
  const m = newMedia(at, location, 'screenshot');
  sightings.push(newSighting(sp, m, at));
  jobs.push({
    id: jid,
    status: 'done',
    submitted_at: new Date(base.getTime() - 60_000).toISOString(),
    started_at:   new Date(base.getTime() - 30_000).toISOString(),
    finished_at:  new Date(base.getTime() + 60_000).toISOString(),
    source_media_ids: [m.id],
    produced_sighting_ids: [sightings[sightings.length - 1].id],
    progress_pct: 100
  });
}

// Recompute species sighting_count / first_seen / last_seen / hero from generated sightings.
const bySpecies = new Map();
for (const s of sightings) {
  if (!bySpecies.has(s.species_id)) bySpecies.set(s.species_id, []);
  bySpecies.get(s.species_id).push(s);
}
const updatedSpecies = species.map((sp) => {
  const list = (bySpecies.get(sp.id) ?? []).slice();
  list.sort((a, b) => a.detected_at.localeCompare(b.detected_at));
  return {
    ...sp,
    sighting_count: list.length,
    first_seen_at:  list[0].detected_at,
    last_seen_at:   list[list.length - 1].detected_at,
    hero_media_id:  list[0].media_id
  };
});

// --- Write -------------------------------------------------------------------
fs.writeFileSync(path.join(DATA, 'species.json'),   JSON.stringify({ items: updatedSpecies }, null, 2) + '\n');
fs.writeFileSync(path.join(DATA, 'media.json'),     JSON.stringify({ items: media },          null, 2) + '\n');
fs.writeFileSync(path.join(DATA, 'sightings.json'), JSON.stringify({ items: sightings },      null, 2) + '\n');
fs.writeFileSync(path.join(DATA, 'jobs.json'),      JSON.stringify({ items: jobs },           null, 2) + '\n');

console.log(`Generated:
  species:   ${updatedSpecies.length}
  locations: ${locations.length}
  media:     ${media.length}
  sightings: ${sightings.length}
  jobs:      ${jobs.length}`);
