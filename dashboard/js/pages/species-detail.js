import { getSpecies, listSpeciesSightings, listMedia } from '../api/endpoints.js';
import { renderTile, speciesAccent } from '../lib/tile.js';
import { fmtDoy, fmtDateTime, pad } from '../lib/format.js';

const SHADE_LABEL = ['Full sun', 'Bright', 'Partial', 'Shaded', 'Deep shade'];

export async function renderSpeciesPage(root, params) {
  const id = params.id;
  root.classList.add('content');
  root.innerHTML = `<h1 class="page-title">Loading…</h1>`;
  const [spec, sightings, media] = await Promise.all([
    getSpecies(id),
    listSpeciesSightings(id),
    listMedia()
  ]);
  const mediaById = new Map(media.items.map((m) => [m.id, m]));
  const heroUri = (spec.hero_media_id && mediaById.get(spec.hero_media_id)?.uri) || `tile://${spec.id}`;
  const accent = speciesAccent(spec.type);

  root.innerHTML = `
    <a href="#/" style="font-family:var(--font-mono); font-size:11px; color:var(--ink-2); text-transform:uppercase; letter-spacing:1px;">← Back to dashboard</a>
    <h1 class="page-title" style="margin-top:8px;">Species detail</h1>

    <div class="species-page">
      <div class="species-hero">
        <div class="img">${renderTile(heroUri, { accent })}</div>
        <div class="meta">
          <div class="dex-num">No. ${pad(spec.dex_number)} · ${spec.rarity}</div>
          <h1>${spec.common_name}</h1>
          <div class="latin">${spec.latin_name}</div>
          <div class="cluster" style="margin-top:6px;">
            ${spec.type.map((t) => `<span class="badge ${t}">${t}</span>`).join('')}
            <span class="rarity-chip ${spec.rarity}">${spec.rarity}</span>
          </div>
          <dl class="species-stats">
            <dt>Shade tolerance</dt><dd>${shadePip(spec.shade_tolerance)}<br><span class="mono muted" style="font-size:10px;">${SHADE_LABEL[spec.shade_tolerance]}</span></dd>
            <dt>Substrate</dt><dd>${(spec.preferred_substrate || ['—']).join(', ')}</dd>
            <dt>Bloom window</dt><dd>${spec.bloom_window ? `${fmtDoy(spec.bloom_window.start_doy)} – ${fmtDoy(spec.bloom_window.end_doy)}` : '—'}</dd>
            <dt>Height</dt><dd>${spec.height_range_cm ? `${spec.height_range_cm[0]}–${spec.height_range_cm[1]} cm` : '—'}</dd>
            <dt>First seen</dt><dd>${fmtDateTime(spec.first_seen_at)}</dd>
            <dt>Last seen</dt><dd>${fmtDateTime(spec.last_seen_at)}</dd>
            <dt>Sightings</dt><dd>${spec.sighting_count}</dd>
          </dl>
        </div>
      </div>

      <div class="species-body">
        <section class="panel">
          <div class="panel-header"><div class="label">A</div><div class="title">Habitat distribution</div></div>
          <div class="panel-body">
            <div class="row" style="gap:32px; align-items:flex-start;">
              <div style="flex:1; min-width:200px;">
                <h3 class="mono muted" style="font-size:10px; letter-spacing:1px;">SHADE LEVEL</h3>
                ${histogram(spec.habitat_histogram.shade.map((b) => ({ label: SHADE_LABEL[b.level], value: b.count })))}
              </div>
              <div style="flex:1; min-width:200px;">
                <h3 class="mono muted" style="font-size:10px; letter-spacing:1px;">WEATHER</h3>
                ${histogram(spec.habitat_histogram.condition.map((b) => ({ label: b.key, value: b.count })))}
              </div>
            </div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-header"><div class="label">B</div><div class="title">Gallery (${sightings.items.length})</div></div>
          <div class="panel-body">
            <div class="gallery">
              ${sightings.items.slice(0, 24).map((s) => {
                const m = mediaById.get(s.media_id);
                return `<div class="tile" title="${fmtDateTime(s.detected_at)} · ${(s.detection.confidence * 100).toFixed(0)}%">${renderTile(m?.uri || `tile://${s.media_id}`, { accent })}</div>`;
              }).join('') || '<div class="empty">No sightings yet.</div>'}
            </div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-header"><div class="label">C</div><div class="title">Weather at sightings</div></div>
          <div class="panel-body">
            ${weatherTable(sightings.items)}
          </div>
        </section>
      </div>
    </div>
  `;
}

function shadePip(level) {
  return `<div class="shade-pip">${[0,1,2,3,4].map((i) => `<span class="${i <= level ? 'on' : ''}"></span>`).join('')}</div>`;
}

function histogram(rows) {
  if (!rows.length) return '<div class="empty">No data.</div>';
  const max = Math.max(1, ...rows.map((r) => r.value));
  const W = 280, H = 130, padL = 56, padB = 18;
  const bw = (W - padL - 6) / rows.length - 6;
  return `<svg class="histogram" viewBox="0 0 ${W} ${H}">
    ${rows.map((r, i) => {
      const h = (H - padB) * (r.value / max);
      const x = padL + i * (bw + 6);
      const y = (H - padB) - h;
      return `<g>
        <rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="2"/>
        <text x="${x + bw / 2}" y="${H - 4}" text-anchor="middle">${r.label}</text>
        <text x="${x + bw / 2}" y="${y - 4}" text-anchor="middle" fill="var(--ink-1)">${r.value}</text>
      </g>`;
    }).join('')}
  </svg>`;
}

function weatherTable(items) {
  if (!items.length) return '<div class="empty">No weather data.</div>';
  const rows = items.slice(0, 12).map((s) => `
    <tr>
      <td>${fmtDateTime(s.detected_at)}</td>
      <td>${s.weather.condition.replace('_', ' ')}</td>
      <td>${s.weather.temp_c.toFixed(1)}°C</td>
      <td>${s.weather.humidity_pct}%</td>
      <td>${s.weather.cloud_cover_pct}%</td>
      <td>${s.sun.phase.replace('_', ' ')}</td>
      <td>${SHADE_LABEL[s.computed_shade_level]}</td>
    </tr>
  `).join('');
  return `<table class="weather-table">
    <thead><tr><th>When</th><th>Condition</th><th>Temp</th><th>Humidity</th><th>Clouds</th><th>Sun phase</th><th>Shade</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}
