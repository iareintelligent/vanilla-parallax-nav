import { route, start } from './router.js';
import { mountStatsStrip }  from './panels/stats-strip.js';
import { mountLiveFeed }    from './panels/live-feed.js';
import { mountPlantdex }    from './panels/plantdex-grid.js';
import { mountSightingsMap } from './panels/sightings-map.js';
import { mountTimeline }    from './panels/timeline.js';
import { mountFilters }     from './panels/filters.js';
import { renderSpeciesPage } from './pages/species-detail.js';

const railEl = document.querySelector('.app-shell > aside');
const mainEl = document.querySelector('.app-shell > main');

// Filters render once at boot — they live in the side rail and persist across routes.
mountFilters(railEl).catch(console.error);

route('/', (root) => {
  root.classList.add('content');
  root.innerHTML = `
    <h1 class="page-title">Field dashboard</h1>
    <div class="dashboard-grid">
      <div class="stats"></div>
      <div class="live"></div>
      <div class="dex"></div>
      <div class="map"></div>
      <div class="time"></div>
    </div>
  `;
  mountStatsStrip   (root.querySelector('.stats')).catch(console.error);
  mountLiveFeed     (root.querySelector('.live')).catch(console.error);
  mountPlantdex     (root.querySelector('.dex')).catch(console.error);
  mountSightingsMap (root.querySelector('.map')).catch(console.error);
  mountTimeline     (root.querySelector('.time')).catch(console.error);
});

route('/species/:id', (root, params) => {
  renderSpeciesPage(root, params).catch((e) => {
    root.innerHTML = `<div class="empty">Failed to load species ${params.id}: ${e.message}</div>`;
  });
});

start(mainEl);
