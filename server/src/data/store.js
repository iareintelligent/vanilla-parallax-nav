const fs   = require('node:fs');
const path = require('node:path');
const { DATA_DIR } = require('../config');

function read(name) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8')).items;
}

const species   = read('species.json');
const locations = read('locations.json');
const media     = read('media.json');
const sightings = read('sightings.json');
const jobs      = read('jobs.json');

// Indexes
const byId = (arr) => new Map(arr.map((x) => [x.id, x]));

const speciesById   = byId(species);
const locationById  = byId(locations);
const mediaById     = byId(media);
const sightingById  = byId(sightings);
const jobById       = byId(jobs);

const sightingsBySpecies = new Map();
const sightingsByMedia   = new Map();
for (const s of sightings) {
  if (!sightingsBySpecies.has(s.species_id)) sightingsBySpecies.set(s.species_id, []);
  sightingsBySpecies.get(s.species_id).push(s);
  if (!sightingsByMedia.has(s.media_id)) sightingsByMedia.set(s.media_id, []);
  sightingsByMedia.get(s.media_id).push(s);
}

module.exports = {
  collections: { species, locations, media, sightings, jobs },
  indexes:     { speciesById, locationById, mediaById, sightingById, jobById,
                 sightingsBySpecies, sightingsByMedia }
};
