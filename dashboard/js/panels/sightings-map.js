import { getMapMarkers, listSpecies } from '../api/endpoints.js';
import { getState, subscribe } from '../state.js';
import { speciesAccent } from '../lib/tile.js';
import { fmtDateTime } from '../lib/format.js';

export async function mountSightingsMap(host) {
  host.classList.add('panel');
  host.innerHTML = `
    <div class="panel-header">
      <div class="label">03 / SIGHTINGS MAP</div>
      <div class="title">Geo-pinned detections</div>
      <div class="muted mono" data-k="count" style="margin-left:auto; font-size:11px;">—</div>
    </div>
    <div class="panel-body no-pad">
      <div class="map-wrap" data-k="map"></div>
    </div>
  `;

  const mapEl = host.querySelector('[data-k="map"]');
  const counter = host.querySelector('[data-k="count"]');

  // Leaflet is loaded via CDN tag in index.html as a global L.
  const map = L.map(mapEl, { zoomControl: true, attributionControl: true })
    .setView([43.6537, -79.3835], 16);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap',
    maxZoom: 19,
    className: 'plantdex-tiles'
  }).addTo(map);

  // Tint the tiles dark via CSS filter
  mapEl.querySelector('.leaflet-tile-pane').style.filter = 'brightness(0.7) contrast(1.05) hue-rotate(-15deg)';

  const sp = await listSpecies();
  const speciesById = new Map(sp.items.map((s) => [s.id, s]));

  let layer = L.layerGroup().addTo(map);
  async function refresh() {
    const f = getState().filters;
    const params = {};
    const data = await getMapMarkers(params);
    layer.clearLayers();
    let visible = 0;
    for (const m of data.markers) {
      const species = speciesById.get(m.species_id);
      if (f.type && species && !species.type.includes(f.type)) continue;
      if (f.rarity && species && species.rarity !== f.rarity) continue;
      visible++;
      const color = speciesAccent(species?.type);
      const icon = L.divIcon({
        className: 'map-pin-wrap',
        html: `<span class="map-pin" style="background:${color}"></span>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7]
      });
      const popup = `
        <div style="font-family: 'Fraunces', serif; min-width:180px;">
          <div style="font-weight:700; font-size:16px;">${species?.common_name ?? m.species_id}</div>
          <div style="font-style:italic; color:#555; font-size:12px;">${species?.latin_name ?? ''}</div>
          <div style="margin-top:6px; font-family:'JetBrains Mono',monospace; font-size:11px; color:#777;">${fmtDateTime(m.detected_at)} · ${(m.confidence * 100).toFixed(0)}%</div>
          <div style="margin-top:8px;"><a href="#/species/${m.species_id}">Open species →</a></div>
        </div>`;
      L.marker([m.lat, m.lon], { icon }).bindPopup(popup).addTo(layer);
    }
    counter.textContent = `${visible} marker${visible === 1 ? '' : 's'}`;
  }

  await refresh();
  return subscribe(refresh);
}
