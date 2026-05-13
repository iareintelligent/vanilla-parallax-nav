import { get, post, sse } from './client.js';

// One named export per REST route. Each mirrors an MCP tool with the same name.
export const listSpecies          = (q) => get('/species', q);
export const getSpecies           = (id) => get(`/species/${id}`);
export const listSpeciesSightings = (id, q) => get(`/species/${id}/sightings`, q);
export const listSightings        = (q) => get('/sightings', q);
export const getSighting          = (id) => get(`/sightings/${id}`);
export const listMedia            = (q) => get('/media', q);
export const submitMedia          = (body) => post('/media', body);
export const getJob               = (id) => get(`/jobs/${id}`);
export const streamJobs           = (onEvent) => sse('/jobs/stream', undefined, onEvent);
export const getTimeline          = (q) => get('/timeline', q);
export const getMapMarkers        = (q) => get('/map/markers', q);
export const getWeather           = (q) => get('/weather', q);
export const getSunPosition       = (q) => get('/sun', q);
export const getGoldenHours       = (q) => get('/sun/golden-hours', q);
export const search               = (q) => get('/search', q);
export const getStatsSummary      = () => get('/stats/summary');
