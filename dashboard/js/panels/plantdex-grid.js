import { listSpecies, listMedia } from '../api/endpoints.js';
import { getState, subscribe } from '../state.js';
import { renderTile } from '../lib/tile.js';
import { pad } from '../lib/format.js';

export async function mountPlantdex(host) {
  host.classList.add('panel');
  host.innerHTML = `
    <div class="panel-header">
      <div class="label">02 / PLANTDEX</div>
      <div class="title">Discovered species</div>
      <div class="muted mono" data-k="count" style="margin-left:auto; font-size:11px;">—</div>
    </div>
    <div class="panel-body no-pad" style="padding:var(--space-4)">
      <div class="dex-grid" data-k="grid"></div>
      <div class="empty" data-k="empty" style="display:none">No species match the current filters.</div>
    </div>
  `;

  // We need media for hero tile palette lookup
  const mediaIndex = new Map();
  try {
    const m = await listMedia();
    for (const it of m.items) mediaIndex.set(it.id, it);
  } catch (e) { console.warn('listMedia failed', e); }

  const grid = host.querySelector('[data-k="grid"]');
  const empty = host.querySelector('[data-k="empty"]');
  const counter = host.querySelector('[data-k="count"]');

  async function refresh() {
    const f = getState().filters;
    const params = {};
    if (f.type) params.type = f.type;
    if (f.rarity) params.rarity = f.rarity;
    if (f.q) params.q = f.q;
    try {
      const data = await listSpecies(params);
      grid.innerHTML = data.items.map((s) => tileHtml(s, mediaIndex)).join('');
      empty.style.display = data.items.length ? 'none' : 'block';
      counter.textContent = `${data.items.length} species`;
    } catch (e) {
      grid.innerHTML = '';
      empty.style.display = 'block';
      empty.textContent = 'Failed to load species: ' + e.message;
    }
  }

  await refresh();
  return subscribe(refresh);
}

function tileHtml(s, mediaIndex) {
  const heroUri = (s.hero_media_id && mediaIndex.get(s.hero_media_id)?.uri) || `tile://${s.id}`;
  const types = s.type.map((t) => `<span class="badge ${t}">${t}</span>`).join('');
  return `
    <a class="dex-tile rarity-${s.rarity}" href="#/species/${s.id}">
      <div class="img">
        ${renderTile(heroUri)}
        <div class="rarity-bar"></div>
      </div>
      <div class="meta">
        <div class="dex-num">No. ${pad(s.dex_number)} · ${s.rarity}</div>
        <div class="name">${s.common_name}</div>
        <div class="latin">${s.latin_name}</div>
        <div class="cluster" style="margin-top:4px">${types}</div>
        <div class="footer">
          <div class="count">${s.sighting_count} sighting${s.sighting_count === 1 ? '' : 's'}</div>
        </div>
      </div>
    </a>
  `;
}
