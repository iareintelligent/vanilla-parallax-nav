const handlers = require('../handlers');
const { Schemas } = require('../schemas');

// Single source of truth. REST router and MCP server both iterate this array.
const registry = [
  { name: 'list_species',           method: 'GET',  path: '/species',                          schema: Schemas.list_species,           handler: handlers.list_species,
    description: 'List discovered species, optionally filtered by type, rarity, or text query.' },
  { name: 'get_species',            method: 'GET',  path: '/species/:id',                      schema: Schemas.get_species,            handler: handlers.get_species,
    description: 'Get one species including recent sightings and habitat histogram.' },
  { name: 'list_species_sightings', method: 'GET',  path: '/species/:id/sightings',            schema: Schemas.list_species_sightings, handler: handlers.list_species_sightings,
    description: 'List sightings for a given species, optionally bounded by time/bbox.' },
  { name: 'list_sightings',         method: 'GET',  path: '/sightings',                        schema: Schemas.list_sightings,         handler: handlers.list_sightings,
    description: 'List sightings across all species with filter set.' },
  { name: 'get_sighting',           method: 'GET',  path: '/sightings/:id',                    schema: Schemas.get_sighting,           handler: handlers.get_sighting,
    description: 'Get a single sighting (detection, weather, sun, shade).' },
  { name: 'list_media',             method: 'GET',  path: '/media',                            schema: Schemas.list_media,             handler: handlers.list_media,
    description: 'List media assets (screenshots, video slices).' },
  { name: 'submit_media',           method: 'POST', path: '/media',                            schema: Schemas.submit_media,           handler: handlers.submit_media,
    description: 'Submit a new media asset for processing; returns the asset + queued job.' },
  { name: 'get_job',                method: 'GET',  path: '/jobs/:id',                         schema: Schemas.get_job,                handler: handlers.get_job,
    description: 'Get a processing job by id.' },
  { name: 'stream_jobs',            method: 'GET',  path: '/jobs/stream',                      schema: Schemas.stream_jobs,            handler: handlers.stream_jobs,
    description: 'Recent processing events. REST surface is SSE; MCP/JSON returns a snapshot.',
    streaming: true },
  { name: 'get_timeline',           method: 'GET',  path: '/timeline',                         schema: Schemas.get_timeline,           handler: handlers.get_timeline,
    description: 'Group media assets into time- or sun-phase-bucketed timeline.' },
  { name: 'get_map_markers',        method: 'GET',  path: '/map/markers',                      schema: Schemas.get_map_markers,        handler: handlers.get_map_markers,
    description: 'Map markers within a bbox (one per sighting).' },
  { name: 'get_weather',            method: 'GET',  path: '/weather',                          schema: Schemas.get_weather,            handler: handlers.get_weather,
    description: 'Weather snapshot for a (lat,lon,time).' },
  { name: 'get_sun_position',       method: 'GET',  path: '/sun',                              schema: Schemas.get_sun_position,       handler: handlers.get_sun_position,
    description: 'Sun azimuth/altitude/phase at a (lat,lon,time).' },
  { name: 'get_golden_hours',       method: 'GET',  path: '/sun/golden-hours',                 schema: Schemas.get_golden_hours,       handler: handlers.get_golden_hours,
    description: 'Golden-hour windows (AM/PM) at a (lat,lon,date).' },
  { name: 'search',                 method: 'GET',  path: '/search',                           schema: Schemas.search,                 handler: handlers.search,
    description: 'Search across species, sightings, and locations.' },
  { name: 'get_stats_summary',      method: 'GET',  path: '/stats/summary',                    schema: Schemas.get_stats_summary,      handler: handlers.get_stats_summary,
    description: 'KPI summary block for the dashboard stats strip.' }
];

module.exports = { registry };
