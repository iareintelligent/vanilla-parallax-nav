const { collections, indexes } = require('../data/store');
const { computeSun, computeShade, goldenHours } = require('../lib/shade');
const { notFound } = require('../lib/errors');

const ALL_PHASES = ['night', 'dawn', 'golden_am', 'midday', 'golden_pm', 'dusk'];

// --- Helpers -----------------------------------------------------------------
function inBbox(lat, lon, bbox) {
  if (!bbox) return true;
  const [minLon, minLat, maxLon, maxLat] = bbox;
  return lon >= minLon && lon <= maxLon && lat >= minLat && lat <= maxLat;
}

function inWindow(at, from, to) {
  if (from && at < from) return false;
  if (to && at > to) return false;
  return true;
}

function speciesType(sp, t) {
  return !t || (sp && sp.type.includes(t));
}

// Pseudo-weather: deterministic from lat/lon/time bucket, sourced from sightings when possible.
function synthWeather(lat, lon, at) {
  // Use the nearest sighting in time at any location as a proxy; otherwise generate.
  let best = null;
  let bestDelta = Infinity;
  const ts = Date.parse(at);
  for (const s of collections.sightings) {
    const d = Math.abs(Date.parse(s.detected_at) - ts);
    if (d < bestDelta) { bestDelta = d; best = s; }
  }
  if (best && bestDelta < 12 * 3600 * 1000) {
    return { ...best.weather, at };
  }
  // Fallback synthetic
  const hour = new Date(at).getUTCHours();
  const cloud = (Math.sin(ts / 1e7) + 1) * 40 + 10;
  return {
    at,
    temp_c: +((15 + 8 * Math.sin((hour - 6) / 12 * Math.PI)).toFixed(1)),
    humidity_pct: 50 + Math.round(20 * Math.cos(ts / 1e7)),
    cloud_cover_pct: Math.round(cloud),
    precip_mm: 0,
    wind_kph: 6 + +(Math.abs(Math.cos(ts / 1e8) * 8).toFixed(1)),
    condition: cloud > 70 ? 'overcast' : cloud > 30 ? 'partly_cloudy' : 'clear'
  };
}

// --- Handlers ----------------------------------------------------------------
async function list_species(input) {
  let items = collections.species.slice();
  if (input.type)   items = items.filter((s) => s.type.includes(input.type));
  if (input.rarity) items = items.filter((s) => s.rarity === input.rarity);
  if (input.q) {
    const q = input.q.toLowerCase();
    items = items.filter((s) =>
      s.common_name.toLowerCase().includes(q) ||
      s.latin_name.toLowerCase().includes(q)
    );
  }
  items.sort((a, b) => a.dex_number - b.dex_number);
  const limit = input.limit ?? items.length;
  return { items: items.slice(0, limit) };
}

async function get_species(input) {
  const sp = indexes.speciesById.get(input.id);
  if (!sp) throw notFound(`species ${input.id} not found`);
  const sightings = (indexes.sightingsBySpecies.get(sp.id) ?? [])
    .slice()
    .sort((a, b) => b.detected_at.localeCompare(a.detected_at));
  const recent = sightings.slice(0, 8);

  const shade = [0, 1, 2, 3, 4].map((level) => ({
    level,
    count: sightings.filter((s) => s.computed_shade_level === level).length
  }));
  const condCounts = new Map();
  for (const s of sightings) {
    condCounts.set(s.weather.condition, (condCounts.get(s.weather.condition) ?? 0) + 1);
  }
  const condition = [...condCounts.entries()].map(([key, count]) => ({ key, count }));

  return { ...sp, recent_sightings: recent, habitat_histogram: { shade, condition } };
}

async function list_species_sightings(input) {
  const sp = indexes.speciesById.get(input.id);
  if (!sp) throw notFound(`species ${input.id} not found`);
  const items = (indexes.sightingsBySpecies.get(sp.id) ?? []).filter(
    (s) => inWindow(s.detected_at, input.from, input.to) && inBbox(s.location.lat, s.location.lon, input.bbox)
  );
  items.sort((a, b) => b.detected_at.localeCompare(a.detected_at));
  return { items };
}

async function list_sightings(input) {
  let items = collections.sightings.slice();
  if (input.species_id) items = items.filter((s) => s.species_id === input.species_id);
  if (input.type)       items = items.filter((s) => speciesType(indexes.speciesById.get(s.species_id), input.type));
  if (input.shade_min != null) items = items.filter((s) => s.computed_shade_level >= input.shade_min);
  if (input.shade_max != null) items = items.filter((s) => s.computed_shade_level <= input.shade_max);
  items = items.filter((s) => inWindow(s.detected_at, input.from, input.to) && inBbox(s.location.lat, s.location.lon, input.bbox));
  items.sort((a, b) => b.detected_at.localeCompare(a.detected_at));
  return { items };
}

async function get_sighting(input) {
  const s = indexes.sightingById.get(input.id);
  if (!s) throw notFound(`sighting ${input.id} not found`);
  return s;
}

async function list_media(input) {
  let items = collections.media.slice();
  if (input.kind)        items = items.filter((m) => m.kind === input.kind);
  if (input.location_id) items = items.filter((m) => m.location.id === input.location_id);
  items = items.filter((m) => inWindow(m.captured_at, input.from, input.to));
  items.sort((a, b) => b.captured_at.localeCompare(a.captured_at));
  return { items };
}

async function submit_media(input) {
  const now = new Date().toISOString();
  const mediaId = 'med_' + String(collections.media.length + 1).padStart(5, '0');
  const jobId   = 'job_' + String(collections.jobs.length + 1).padStart(5, '0');
  const location = indexes.locationById.get(input.location.id) ?? input.location;
  const media = {
    id: mediaId,
    kind: input.kind,
    uri: input.uri,
    thumb_uri: input.uri,
    captured_at: input.captured_at,
    location,
    job_id: jobId
  };
  const job = {
    id: jobId,
    status: 'queued',
    submitted_at: now,
    source_media_ids: [mediaId],
    progress_pct: 0
  };
  collections.media.push(media);
  collections.jobs.push(job);
  indexes.mediaById.set(media.id, media);
  indexes.jobById.set(job.id, job);
  return { media, job };
}

async function get_job(input) {
  const j = indexes.jobById.get(input.id);
  if (!j) throw notFound(`job ${input.id} not found`);
  return j;
}

async function stream_jobs(input) {
  // For non-streaming surfaces (one-shot REST/MCP call), return the most recent N events.
  const since = input.since ? Date.parse(input.since) : 0;
  const events = collections.jobs
    .filter((j) => Date.parse(j.submitted_at) >= since)
    .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at))
    .slice(0, 20)
    .map((j) => ({ at: j.submitted_at, job: j }));
  return { events };
}

async function get_timeline(input) {
  const items = collections.media.filter((m) => inWindow(m.captured_at, input.from, input.to));
  const buckets = new Map();
  for (const m of items) {
    let key;
    if (input.group_by === 'sun_phase') {
      const loc = m.location;
      const sun = computeSun(loc.lat, loc.lon, m.captured_at);
      key = sun.phase;
    } else {
      key = m.captured_at.slice(0, 10);
    }
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(m);
  }
  const order = input.group_by === 'sun_phase' ? ALL_PHASES : [...buckets.keys()].sort();
  const out = order
    .filter((k) => buckets.has(k))
    .map((key) => ({ key, media: buckets.get(key).sort((a, b) => a.captured_at.localeCompare(b.captured_at)) }));
  return { buckets: out };
}

async function get_map_markers(input) {
  let items = collections.sightings.slice();
  items = items.filter((s) => inBbox(s.location.lat, s.location.lon, input.bbox));
  // Pluck a compact projection.
  const markers = items.map((s) => ({
    id: s.id,
    species_id: s.species_id,
    lat: s.location.lat,
    lon: s.location.lon,
    detected_at: s.detected_at,
    confidence: s.detection.confidence
  }));
  return { markers };
}

async function get_weather(input) {
  return synthWeather(input.lat, input.lon, input.at);
}

async function get_sun_position(input) {
  return computeSun(input.lat, input.lon, input.at);
}

async function get_golden_hours(input) {
  return goldenHours(input.lat, input.lon, input.date);
}

async function search(input) {
  const q = input.q.toLowerCase();
  const kinds = (input.kinds ? input.kinds.split(',') : ['species', 'sighting', 'location']);
  const results = [];
  if (kinds.includes('species')) {
    for (const s of collections.species) {
      const hay = (s.common_name + ' ' + s.latin_name).toLowerCase();
      const idx = hay.indexOf(q);
      if (idx >= 0) results.push({ kind: 'species', id: s.id, label: `${s.common_name} (${s.latin_name})`, score: 1 - idx / hay.length });
    }
  }
  if (kinds.includes('location')) {
    for (const l of collections.locations) {
      if ((l.name ?? '').toLowerCase().includes(q)) results.push({ kind: 'location', id: l.id, label: l.name, score: 0.8 });
    }
  }
  if (kinds.includes('sighting')) {
    for (const s of collections.sightings.slice(0, 200)) {
      const sp = indexes.speciesById.get(s.species_id);
      if (!sp) continue;
      if (sp.common_name.toLowerCase().includes(q)) {
        results.push({ kind: 'sighting', id: s.id, label: `${sp.common_name} @ ${s.location.name ?? s.location.id} (${s.detected_at.slice(0,10)})`, score: 0.5 });
      }
    }
  }
  results.sort((a, b) => b.score - a.score);
  return { results: results.slice(0, 25) };
}

async function get_stats_summary() {
  const now = Date.now();
  const sightings24h = collections.sightings.filter((s) => now - Date.parse(s.detected_at) < 24 * 3600 * 1000).length;
  const active = collections.jobs.filter((j) => j.status === 'queued' || j.status === 'running').length;
  // Sun phase at primary location (first one) right now.
  const loc = collections.locations[0];
  const phase = computeSun(loc.lat, loc.lon, new Date().toISOString()).phase;
  return {
    species_discovered: collections.species.filter((s) => s.sighting_count > 0).length,
    sightings_24h: sightings24h,
    active_jobs: active,
    current_sun_phase: phase
  };
}

module.exports = {
  list_species, get_species, list_species_sightings,
  list_sightings, get_sighting,
  list_media, submit_media,
  get_job, stream_jobs,
  get_timeline, get_map_markers,
  get_weather, get_sun_position, get_golden_hours,
  search, get_stats_summary
};
