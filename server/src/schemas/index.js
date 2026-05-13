const { z } = require('zod');

// --- Primitives -------------------------------------------------------------
const ISO   = z.string().min(1);                    // we don't strictly validate ISO8601 here
const Lat   = z.coerce.number().min(-90).max(90);
const Lon   = z.coerce.number().min(-180).max(180);
const Bbox  = z.string().transform((s, ctx) => {
  const parts = s.split(',').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'bbox must be "minLon,minLat,maxLon,maxLat"' });
    return z.NEVER;
  }
  return parts;
});

const TypeEnum = z.enum(['flowering', 'foliage', 'fungus', 'fauna', 'lichen', 'moss', 'grass']);
const Rarity   = z.enum(['common', 'uncommon', 'rare', 'legendary']);
const Phase    = z.enum(['night', 'dawn', 'golden_am', 'midday', 'golden_pm', 'dusk']);
const JobStatus = z.enum(['queued', 'running', 'done', 'failed']);
const MediaKind = z.enum(['screenshot', 'video_slice']);
const Canopy   = z.enum(['open', 'sparse', 'dappled', 'closed']);
const GroupBy  = z.enum(['day', 'sun_phase']);

const Location = z.object({
  id: z.string(),
  name: z.string().optional(),
  lat: z.number(),
  lon: z.number(),
  elevation_m: z.number().optional(),
  canopy_hint: Canopy.optional(),
  terrain_slope_deg: z.number().optional(),
  terrain_aspect_deg: z.number().optional()
});

const WeatherSnapshot = z.object({
  at: ISO,
  temp_c: z.number(),
  humidity_pct: z.number(),
  cloud_cover_pct: z.number(),
  precip_mm: z.number(),
  wind_kph: z.number(),
  condition: z.enum(['clear', 'partly_cloudy', 'overcast', 'rain', 'fog', 'snow'])
});

const SunSnapshot = z.object({
  at: ISO,
  azimuth_deg: z.number(),
  altitude_deg: z.number(),
  phase: Phase,
  golden_hour_am: z.object({ start: ISO, end: ISO }).optional(),
  golden_hour_pm: z.object({ start: ISO, end: ISO }).optional()
});

const Species = z.object({
  id: z.string(),
  dex_number: z.number(),
  common_name: z.string(),
  latin_name: z.string(),
  type: z.array(TypeEnum),
  rarity: Rarity,
  shade_tolerance: z.number().int().min(0).max(4),
  preferred_substrate: z.array(z.string()).optional(),
  bloom_window: z.object({ start_doy: z.number(), end_doy: z.number() }).optional(),
  height_range_cm: z.tuple([z.number(), z.number()]).optional(),
  hero_media_id: z.string().optional(),
  first_seen_at: ISO,
  last_seen_at: ISO,
  sighting_count: z.number()
});

const Detection = z.object({
  species_id: z.string(),
  confidence: z.number(),
  bbox: z.tuple([z.number(), z.number(), z.number(), z.number()])
});

const MediaAsset = z.object({
  id: z.string(),
  kind: MediaKind,
  uri: z.string(),
  thumb_uri: z.string(),
  captured_at: ISO,
  location: Location,
  duration_s: z.number().optional(),
  job_id: z.string()
});

const Sighting = z.object({
  id: z.string(),
  species_id: z.string(),
  media_id: z.string(),
  detected_at: ISO,
  location: Location,
  detection: Detection,
  weather: WeatherSnapshot,
  sun: SunSnapshot,
  computed_shade_level: z.number().int().min(0).max(4)
});

const ProcessingJob = z.object({
  id: z.string(),
  status: JobStatus,
  submitted_at: ISO,
  started_at: ISO.optional(),
  finished_at: ISO.optional(),
  source_media_ids: z.array(z.string()),
  produced_sighting_ids: z.array(z.string()).optional(),
  error: z.string().optional(),
  progress_pct: z.number().optional()
});

// --- Input/output per endpoint ---------------------------------------------
const Empty = z.object({}).passthrough();

const Schemas = {
  list_species: {
    input: z.object({
      type: TypeEnum.optional(),
      rarity: Rarity.optional(),
      q: z.string().optional(),
      limit: z.coerce.number().int().positive().max(200).optional(),
      cursor: z.string().optional()
    }).passthrough(),
    output: z.object({ items: z.array(Species), next_cursor: z.string().optional() })
  },
  get_species: {
    input: z.object({ id: z.string() }),
    output: Species.extend({
      recent_sightings: z.array(Sighting),
      habitat_histogram: z.object({
        shade: z.array(z.object({ level: z.number(), count: z.number() })),
        condition: z.array(z.object({ key: z.string(), count: z.number() }))
      })
    })
  },
  list_species_sightings: {
    input: z.object({ id: z.string(), from: ISO.optional(), to: ISO.optional(), bbox: Bbox.optional() }),
    output: z.object({ items: z.array(Sighting) })
  },
  list_sightings: {
    input: z.object({
      species_id: z.string().optional(),
      from: ISO.optional(),
      to: ISO.optional(),
      bbox: Bbox.optional(),
      type: TypeEnum.optional(),
      shade_min: z.coerce.number().int().min(0).max(4).optional(),
      shade_max: z.coerce.number().int().min(0).max(4).optional()
    }).passthrough(),
    output: z.object({ items: z.array(Sighting) })
  },
  get_sighting: {
    input: z.object({ id: z.string() }),
    output: Sighting
  },
  list_media: {
    input: z.object({
      kind: MediaKind.optional(),
      from: ISO.optional(),
      to: ISO.optional(),
      location_id: z.string().optional()
    }).passthrough(),
    output: z.object({ items: z.array(MediaAsset) })
  },
  submit_media: {
    input: z.object({
      kind: MediaKind,
      uri: z.string(),
      captured_at: ISO,
      location: Location
    }),
    output: z.object({ media: MediaAsset, job: ProcessingJob })
  },
  get_job: {
    input: z.object({ id: z.string() }),
    output: ProcessingJob
  },
  stream_jobs: {
    input: z.object({ since: ISO.optional() }).passthrough(),
    output: z.object({ events: z.array(z.object({ at: ISO, job: ProcessingJob, frame: z.unknown().optional() })) })
  },
  get_timeline: {
    input: z.object({ from: ISO, to: ISO, group_by: GroupBy.default('day') }).passthrough(),
    output: z.object({ buckets: z.array(z.object({ key: z.string(), media: z.array(MediaAsset) })) })
  },
  get_map_markers: {
    input: z.object({ bbox: Bbox.optional(), filters: z.string().optional() }).passthrough(),
    output: z.object({
      markers: z.array(z.object({
        id: z.string(),
        species_id: z.string(),
        lat: z.number(),
        lon: z.number(),
        detected_at: ISO,
        confidence: z.number()
      }))
    })
  },
  get_weather: {
    input: z.object({ lat: Lat, lon: Lon, at: ISO }),
    output: WeatherSnapshot
  },
  get_sun_position: {
    input: z.object({ lat: Lat, lon: Lon, at: ISO }),
    output: SunSnapshot
  },
  get_golden_hours: {
    input: z.object({ lat: Lat, lon: Lon, date: ISO }),
    output: z.object({ am: z.object({ start: ISO, end: ISO }), pm: z.object({ start: ISO, end: ISO }) })
  },
  search: {
    input: z.object({ q: z.string(), kinds: z.string().optional() }).passthrough(),
    output: z.object({
      results: z.array(z.object({
        kind: z.enum(['species', 'sighting', 'location']),
        id: z.string(),
        label: z.string(),
        score: z.number()
      }))
    })
  },
  get_stats_summary: {
    input: Empty,
    output: z.object({
      species_discovered: z.number(),
      sightings_24h: z.number(),
      active_jobs: z.number(),
      current_sun_phase: Phase
    })
  }
};

module.exports = { Schemas, models: { Location, WeatherSnapshot, SunSnapshot, Species, Sighting, MediaAsset, ProcessingJob } };
