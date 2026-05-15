#!/usr/bin/env node
// Renders the dashboard as a static markdown report + a self-contained, JS-free HTML
// snapshot — both backed by the same JSON the live webservice serves. Outputs:
//   /home/user/vanilla-parallax-nav/dashboard/snapshot.md
//   /home/user/vanilla-parallax-nav/dashboard/snapshot.html

const fs   = require('node:fs');
const path = require('node:path');

// Reuse server pieces so the snapshot is byte-equivalent to what `/api` returns.
process.env.PORT = '0'; // make config import side-effect-free
const handlers   = require('../src/handlers');
const { collections, indexes } = require('../src/data/store');
const { computeSun } = require('../src/lib/shade');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT_MD   = path.join(ROOT, 'dashboard', 'snapshot.md');
const OUT_HTML = path.join(ROOT, 'dashboard', 'snapshot.html');

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------
const PHASE_LABEL = { night: 'Night', dawn: 'Dawn', golden_am: 'Golden AM', midday: 'Midday', golden_pm: 'Golden PM', dusk: 'Dusk' };
const SHADE_LABEL = ['Full sun', 'Bright', 'Partial', 'Shaded', 'Deep shade'];
const PALETTES = {
  open:    ['#3F5B30', '#6B8C42', '#C8E26A', '#F2B14B'],
  sparse:  ['#33483B', '#587259', '#A9C29E', '#E1D26B'],
  dappled: ['#1C2A21', '#446246', '#88B077', '#D6E68C'],
  closed:  ['#0E1A14', '#1F3424', '#3C5A3B', '#7BA56B']
};
const TYPE_ACCENT = {
  flowering: '#F49AC2', foliage: '#6FCF7A', fungus: '#C48A4E',
  fauna: '#E26A6A', lichen: '#9BD3A8', moss: '#4FA37A', grass: '#C8E26A'
};
function speciesAccent(types) { return TYPE_ACCENT[types?.[0]] || '#6FCF7A'; }
function hash(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function renderTile(uri, { width = 200, height = 150, accent } = {}) {
  let palette = 'dappled';
  try { const u = new URL(uri.replace('tile://', 'http://x/')); palette = u.searchParams.get('palette') || 'dappled'; } catch {}
  const [a, b, c, d] = PALETTES[palette] || PALETTES.dappled;
  const seed = hash(uri || 'x');
  const r = rng(seed);
  const layers = 6 + Math.floor(r() * 4);
  const stops = [];
  for (let i = 0; i < layers; i++) {
    const cx = r() * width, cy = r() * height, rr = 20 + r() * 60;
    const fill = [a, b, c, d, accent || c][Math.floor(r() * 5)];
    const op = (0.35 + r() * 0.4).toFixed(2);
    stops.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rr.toFixed(1)}" fill="${fill}" opacity="${op}"/>`);
  }
  const stems = 3 + Math.floor(r() * 5);
  let stemsSvg = '';
  for (let i = 0; i < stems; i++) {
    const x = (i + r() * 0.6) * (width / stems);
    const y2 = height * (0.3 + r() * 0.5);
    stemsSvg += `<line x1="${x.toFixed(1)}" y1="${height}" x2="${(x + (r() - 0.5) * 14).toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${b}" stroke-width="${(1 + r() * 1.5).toFixed(1)}" opacity="0.6"/>`;
  }
  return `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">` +
    `<defs><radialGradient id="bg${seed}" cx="50%" cy="35%" r="80%"><stop offset="0%" stop-color="${b}" stop-opacity="0.9"/><stop offset="100%" stop-color="${a}" stop-opacity="1"/></radialGradient></defs>` +
    `<rect width="${width}" height="${height}" fill="url(#bg${seed})"/>${stops.join('')}${stemsSvg}</svg>`;
}

const pad   = (n, w = 3) => String(n).padStart(w, '0');
const fmtT  = (iso) => new Date(iso).toISOString().slice(11, 16) + 'Z';
const fmtDT = (iso) => new Date(iso).toISOString().replace('T', ' ').slice(0, 16) + 'Z';
const fmtD  = (iso) => new Date(iso).toISOString().slice(0, 10);

// ---------------------------------------------------------------------------
// Markdown snapshot
// ---------------------------------------------------------------------------
async function renderMarkdown() {
  const stats   = await handlers.get_stats_summary({});
  const sp      = await handlers.list_species({});
  const sight   = await handlers.list_sightings({});
  const media   = await handlers.list_media({});
  const jobs    = collections.jobs.slice().sort((a, b) => b.submitted_at.localeCompare(a.submitted_at));
  const tlSun   = await handlers.get_timeline({ from: '2025-01-01', to: '2026-12-31', group_by: 'sun_phase' });
  const tlDay   = await handlers.get_timeline({ from: '2025-01-01', to: '2026-12-31', group_by: 'day' });
  const detail  = await handlers.get_species({ id: 'spc_0011' }); // Lion's Mane — most interesting
  const detailS = await handlers.list_species_sightings({ id: 'spc_0011' });

  const lines = [];
  const P = (s) => lines.push(s);

  P('# PlantDex — Field Dashboard (static snapshot)');
  P('');
  P('Snapshot of `http://localhost:8787/dashboard/` rendered from the bundled mock data. ' +
    'Same JSON the webservice serves over `/api` and the embedded MCP server exposes as tools.');
  P('');
  P('## Top bar');
  P('');
  P('```');
  P(`  PlantDex  v0.1 · field build      [ Dashboard ]                              16 tools · MCP live`);
  P('```');
  P('');
  P('## Stats strip');
  P('');
  P('| Species discovered | Sightings · 24h | Active jobs | Sun phase |');
  P('| ---: | ---: | ---: | :---: |');
  P(`| ${stats.species_discovered} | ${stats.sightings_24h} | ${stats.active_jobs} | ${PHASE_LABEL[stats.current_sun_phase]} |`);
  P('');

  P('## Filter rail (left)');
  P('');
  P('- **Search**: free-text on common + latin name');
  P('- **Type chips**: flowering · foliage · fungus · fauna · lichen · moss · grass');
  P('- **Rarity chips**: common · uncommon · rare · legendary');
  P('- **Shade tolerance**: 0 (full sun) … 4 (deep shade)');
  P('- **Date range**: FROM / TO');
  P('- **Reset filters**');
  P('');

  P('## Live feed (panel 01)');
  P('');
  P('Streams `/jobs/stream` (SSE). Snapshot of the 8 most-recent processing events:');
  P('');
  P('| Status | Job | When | Source media | Sightings produced | Progress |');
  P('| --- | --- | --- | --- | --- | --- |');
  const sigToSp = new Map(sight.items.map((s) => [s.id, s.species_id]));
  const spById  = new Map(sp.items.map((s) => [s.id, s]));
  for (const j of jobs.slice(0, 8)) {
    const pills = (j.produced_sighting_ids || []).slice(0, 3).map((sid) => {
      const sx = spById.get(sigToSp.get(sid));
      return sx ? sx.common_name : '?';
    }).join(', ') || `(${j.source_media_ids?.length ?? 0} media in batch)`;
    P(`| ${j.status.toUpperCase()} | \`${j.id}\` | ${fmtDT(j.submitted_at)} | ${j.source_media_ids?.length ?? 0} | ${pills} | ${j.progress_pct ?? 0}% |`);
  }
  P('');

  P('## PlantDex grid (panel 02)');
  P('');
  P(`${sp.items.length} species, sorted by dex number. Tile shows a synthesized SVG specimen, dex no., rarity bar, common + latin name, type badges, sighting count.`);
  P('');
  P('| # | Name | Latin | Types | Rarity | Shade | Sightings | Last seen |');
  P('| ---: | --- | --- | --- | --- | :---: | ---: | --- |');
  for (const s of sp.items) {
    P(`| ${pad(s.dex_number)} | ${s.common_name} | *${s.latin_name}* | ${s.type.join(', ')} | ${s.rarity} | ${s.shade_tolerance} | ${s.sighting_count} | ${fmtD(s.last_seen_at)} |`);
  }
  P('');

  P('## Sightings map (panel 03)');
  P('');
  P(`Leaflet + OSM, dark-tinted. ${sight.items.length} markers across ${collections.locations.length} named locations, color-coded by primary species type.`);
  P('');
  const bySite = new Map();
  for (const s of sight.items) {
    const k = s.location.id;
    if (!bySite.has(k)) bySite.set(k, []);
    bySite.get(k).push(s);
  }
  for (const loc of collections.locations) {
    const list = (bySite.get(loc.id) || []).slice().sort((a, b) => b.detected_at.localeCompare(a.detected_at));
    P(`### ${loc.name}  \`(${loc.lat}, ${loc.lon})\`  · canopy: ${loc.canopy_hint} · slope ${loc.terrain_slope_deg ?? 0}° aspect ${loc.terrain_aspect_deg ?? 0}°`);
    P('');
    P(`${list.length} sighting${list.length === 1 ? '' : 's'}:`);
    P('');
    for (const s of list.slice(0, 8)) {
      const sx = spById.get(s.species_id);
      P(`- ${fmtDT(s.detected_at)} · **${sx?.common_name ?? s.species_id}** · ${(s.detection.confidence * 100).toFixed(0)}% · ${s.weather.condition}, ${s.weather.temp_c.toFixed(1)}°C · sun ${PHASE_LABEL[s.sun.phase]} · shade ${SHADE_LABEL[s.computed_shade_level]}`);
    }
    if (list.length > 8) P(`- … and ${list.length - 8} more`);
    P('');
  }

  P('## Timeline (panel 04)');
  P('');
  P('Horizontal swimlanes; each chip tinted by the sun phase of the capture.');
  P('');
  P('### Group by sun phase');
  P('');
  P('| Phase | Media | Distribution |');
  P('| --- | ---: | --- |');
  const phaseOrder = ['dawn','golden_am','midday','golden_pm','dusk','night'];
  for (const k of phaseOrder) {
    const b = tlSun.buckets.find((b) => b.key === k);
    P(`| ${PHASE_LABEL[k]} | ${b?.media.length ?? 0} | ${'█'.repeat(Math.round((b?.media.length ?? 0) / 2)) || '·'} |`);
  }
  P('');
  P('### Group by day (top 10 most-active dates)');
  P('');
  const byDay = tlDay.buckets.slice().sort((a, b) => b.media.length - a.media.length).slice(0, 10);
  P('| Date | Media |');
  P('| --- | ---: |');
  for (const b of byDay) P(`| ${b.key} | ${b.media.length} |`);
  P('');

  P('## Species detail (`/species/spc_0011`)');
  P('');
  P('Clicking a dex tile opens its detail page. Example: the rarest find on the property.');
  P('');
  P(`### No.${pad(detail.dex_number)} · **${detail.common_name}**`);
  P(`*${detail.latin_name}*`);
  P('');
  P(`- **Type**: ${detail.type.join(', ')}`);
  P(`- **Rarity**: ${detail.rarity}`);
  P(`- **Shade tolerance**: ${detail.shade_tolerance} — ${SHADE_LABEL[detail.shade_tolerance]}`);
  P(`- **Substrate**: ${(detail.preferred_substrate || []).join(', ')}`);
  P(`- **Height**: ${detail.height_range_cm ? detail.height_range_cm.join('–') + ' cm' : '—'}`);
  P(`- **Bloom window**: ${detail.bloom_window ? `DOY ${detail.bloom_window.start_doy}–${detail.bloom_window.end_doy}` : '—'}`);
  P(`- **First seen**: ${fmtDT(detail.first_seen_at)}`);
  P(`- **Last seen**: ${fmtDT(detail.last_seen_at)}`);
  P(`- **Sightings**: ${detail.sighting_count}`);
  P('');
  P('**Habitat — shade level histogram**');
  P('');
  P('| Level | Label | Count |');
  P('| ---: | --- | ---: |');
  for (const b of detail.habitat_histogram.shade) P(`| ${b.level} | ${SHADE_LABEL[b.level]} | ${b.count} |`);
  P('');
  P('**Habitat — weather condition histogram**');
  P('');
  if (detail.habitat_histogram.condition.length) {
    P('| Condition | Count |');
    P('| --- | ---: |');
    for (const b of detail.habitat_histogram.condition) P(`| ${b.key} | ${b.count} |`);
  } else {
    P('_no data_');
  }
  P('');
  P(`**Gallery** — ${detailS.items.length} media tiles (synthesized SVG specimens):`);
  P('');
  for (const s of detailS.items) {
    P(`- ${fmtDT(s.detected_at)} · ${s.location.name} · ${(s.detection.confidence * 100).toFixed(0)}% · sun ${PHASE_LABEL[s.sun.phase]}, shade ${SHADE_LABEL[s.computed_shade_level]} · ${s.weather.condition} ${s.weather.temp_c.toFixed(1)}°C`);
  }
  P('');

  P('## Visual system');
  P('');
  P('- Background `#0E1411`, panels `#16201B`, cards `#1E2A24`');
  P('- Accent (CTAs, live pulse, rarity bar uncommon): `#C8E26A` (lichen green)');
  P('- Golden-hour accent: `#F2B14B`');
  P('- Type badge palette: flowering pink, foliage green, fungus tan, fauna red, lichen mint, moss teal, grass lime');
  P('- Rarity colors: common `#A8B6AC`, uncommon `#6FCF7A`, rare `#B79CFF`, legendary `#FFD66B` with glow');
  P('- Fonts: **Fraunces** (display serif), **Inter** (body), **JetBrains Mono** (badges, dex numbers)');
  P('- Panel chrome: 1px line, 12px radius, mono micro-label "01 / LIVE FEED" header');
  P('');

  P('## API surface');
  P('');
  P('All 16 REST endpoints are mirrored 1:1 as MCP tools at `/mcp` (Streamable HTTP). Payloads are byte-identical between surfaces.');
  P('');
  P('```');
  P('GET  /api/species                       -> list_species');
  P('GET  /api/species/:id                   -> get_species');
  P('GET  /api/species/:id/sightings         -> list_species_sightings');
  P('GET  /api/sightings                     -> list_sightings');
  P('GET  /api/sightings/:id                 -> get_sighting');
  P('GET  /api/media                         -> list_media');
  P('POST /api/media                         -> submit_media');
  P('GET  /api/jobs/:id                      -> get_job');
  P('GET  /api/jobs/stream  (SSE)            -> stream_jobs');
  P('GET  /api/timeline                      -> get_timeline');
  P('GET  /api/map/markers                   -> get_map_markers');
  P('GET  /api/weather                       -> get_weather');
  P('GET  /api/sun                           -> get_sun_position');
  P('GET  /api/sun/golden-hours              -> get_golden_hours');
  P('GET  /api/search                        -> search');
  P('GET  /api/stats/summary                 -> get_stats_summary');
  P('```');
  P('');

  fs.writeFileSync(OUT_MD, lines.join('\n') + '\n');
  console.log('wrote', OUT_MD, '(' + lines.length + ' lines)');
}

// ---------------------------------------------------------------------------
// Self-contained HTML snapshot
// ---------------------------------------------------------------------------
function inlineCss() {
  // Concatenate the four CSS files so the snapshot needs no extra requests.
  return ['tokens', 'base', 'components', 'pages']
    .map((n) => fs.readFileSync(path.join(ROOT, 'dashboard', 'assets', 'css', n + '.css'), 'utf8'))
    .join('\n\n');
}

function staticMapSvg(sightings, locations, spById, width = 760, height = 360) {
  const lats = locations.map((l) => l.lat);
  const lons = locations.map((l) => l.lon);
  const padN = 0.0005;
  const minLat = Math.min(...lats) - padN, maxLat = Math.max(...lats) + padN;
  const minLon = Math.min(...lons) - padN, maxLon = Math.max(...lons) + padN;
  const padPx = 24;
  const project = (lat, lon) => ({
    x: padPx + ((lon - minLon) / (maxLon - minLon)) * (width  - padPx * 2),
    y: padPx + (1 - (lat - minLat) / (maxLat - minLat)) * (height - padPx * 2)
  });
  let body = '';
  // backdrop grid
  for (let i = 0; i <= 4; i++) {
    const yy = padPx + (i / 4) * (height - padPx * 2);
    const xx = padPx + (i / 4) * (width  - padPx * 2);
    body += `<line x1="${padPx}" y1="${yy}" x2="${width - padPx}" y2="${yy}" stroke="#1F2A24"/>`;
    body += `<line x1="${xx}" y1="${padPx}" x2="${xx}" y2="${height - padPx}" stroke="#1F2A24"/>`;
  }
  // location halos
  for (const l of locations) {
    const p = project(l.lat, l.lon);
    body += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="34" fill="#26342B" opacity="0.6"/>`;
    body += `<text x="${(p.x + 10).toFixed(1)}" y="${(p.y - 12).toFixed(1)}" fill="#A8B6AC" font-family="JetBrains Mono, monospace" font-size="10">${escapeHtml(l.name)}</text>`;
  }
  // sighting markers
  for (const s of sightings) {
    const p = project(s.location.lat, s.location.lon);
    const sp = spById.get(s.species_id);
    const color = speciesAccent(sp?.type);
    // Spread overlapping markers slightly using sighting id hash for jitter
    const h = hash(s.id);
    const dx = ((h % 100) / 100 - 0.5) * 18;
    const dy = (((h >> 8) % 100) / 100 - 0.5) * 18;
    body += `<circle cx="${(p.x + dx).toFixed(1)}" cy="${(p.y + dy).toFixed(1)}" r="4" fill="${color}" stroke="#0E1411" stroke-width="1.5"><title>${escapeHtml(sp?.common_name || s.species_id)} · ${s.detected_at.slice(0,16).replace('T',' ')}</title></circle>`;
  }
  // legend
  const legendTypes = ['flowering','foliage','fungus','fauna','lichen','moss','grass'];
  let lx = padPx;
  const ly = height - 4;
  let legend = '';
  for (const t of legendTypes) {
    legend += `<circle cx="${lx}" cy="${ly}" r="4" fill="${TYPE_ACCENT[t]}"/><text x="${lx + 8}" y="${ly + 3}" fill="#A8B6AC" font-family="JetBrains Mono, monospace" font-size="10">${t}</text>`;
    lx += 70;
  }
  return `<svg viewBox="0 0 ${width} ${height + 10}" width="100%" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
    <rect width="${width}" height="${height}" fill="#16201B"/>
    ${body}
    ${legend}
  </svg>`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function renderHtml() {
  const stats   = await handlers.get_stats_summary({});
  const spRes   = await handlers.list_species({});
  const sigRes  = await handlers.list_sightings({});
  const mediaRes = await handlers.list_media({});
  const jobs    = collections.jobs.slice().sort((a, b) => b.submitted_at.localeCompare(a.submitted_at));
  const tl      = await handlers.get_timeline({ from: '2025-01-01', to: '2026-12-31', group_by: 'sun_phase' });
  const detail  = await handlers.get_species({ id: 'spc_0011' });
  const detailSig = await handlers.list_species_sightings({ id: 'spc_0011' });

  const sp     = spRes.items;
  const sight  = sigRes.items;
  const spById = new Map(sp.map((s) => [s.id, s]));
  const mediaById = new Map(mediaRes.items.map((m) => [m.id, m]));
  const sigToSp = new Map(sight.map((s) => [s.id, s.species_id]));

  const css = inlineCss();

  const liveRows = jobs.slice(0, 8).map((j) => {
    const mid = j.source_media_ids?.[0];
    const m = mid && mediaById.get(mid);
    const uri = m?.uri || `tile://${mid || j.id}`;
    const cls = j.status === 'running' ? 'live' : j.status;
    const pills = (j.produced_sighting_ids || []).slice(0, 3).map((sid) => {
      const sx = spById.get(sigToSp.get(sid));
      return sx ? `<span class="badge ${sx.type[0]}">${escapeHtml(sx.common_name)}</span>` : '';
    }).join('');
    const bar = (j.status === 'running' || j.status === 'queued')
      ? `<div class="progress" style="margin-top:6px;"><div class="bar" style="width:${j.progress_pct ?? 0}%"></div></div>` : '';
    return `<div class="feed-row ${cls}">
      <div class="thumb">${renderTile(uri, { width: 56, height: 42 })}</div>
      <div class="meta">
        <div class="top"><span class="status-dot"></span><span>${j.status.toUpperCase()}</span><span>·</span><span>${fmtT(j.submitted_at)}</span></div>
        <div class="pills">${pills || `<span class="muted mono" style="font-size:11px;">${j.source_media_ids?.length ?? 0} media in batch</span>`}</div>
        ${bar}
      </div>
      <div class="conf mono">${j.progress_pct != null ? j.progress_pct + '%' : ''}</div>
    </div>`;
  }).join('');

  const dexTiles = sp.map((s) => {
    const heroUri = (s.hero_media_id && mediaById.get(s.hero_media_id)?.uri) || `tile://${s.id}`;
    const types = s.type.map((t) => `<span class="badge ${t}">${t}</span>`).join('');
    return `<div class="dex-tile rarity-${s.rarity}">
      <div class="img">${renderTile(heroUri)}<div class="rarity-bar"></div></div>
      <div class="meta">
        <div class="dex-num">No. ${pad(s.dex_number)} · ${s.rarity}</div>
        <div class="name">${escapeHtml(s.common_name)}</div>
        <div class="latin">${escapeHtml(s.latin_name)}</div>
        <div class="cluster" style="margin-top:4px">${types}</div>
        <div class="footer"><div class="count">${s.sighting_count} sighting${s.sighting_count === 1 ? '' : 's'}</div></div>
      </div>
    </div>`;
  }).join('');

  // Timeline rendered as a wider table-like swimlane.
  const phaseOrder = ['dawn','golden_am','midday','golden_pm','dusk','night'];
  const timeline = phaseOrder.map((k) => {
    const b = tl.buckets.find((b) => b.key === k);
    const count = b?.media.length || 0;
    const start = b ? b.media.reduce((m, x) => Math.min(m, Date.parse(x.captured_at)), Infinity) : 0;
    const end   = b ? b.media.reduce((m, x) => Math.max(m, Date.parse(x.captured_at)), -Infinity) : 0;
    const span  = Math.max(1, end - start);
    const chips = (b?.media || []).map((m) => {
      const pct = ((Date.parse(m.captured_at) - start) / span) * 100;
      return `<div class="chip-media phase-${k}" style="left: calc(${pct.toFixed(1)}% - 7px)" title="${fmtT(m.captured_at)}"></div>`;
    }).join('');
    return `<div class="swimlane">
      <div class="lane-key">${PHASE_LABEL[k]}<br><span class="mono muted" style="font-size:10px;">${count} media</span></div>
      <div class="lane-track">${chips}</div>
    </div>`;
  }).join('');

  // Species detail rendered inline.
  const detailHeroUri = (detail.hero_media_id && mediaById.get(detail.hero_media_id)?.uri) || `tile://${detail.id}`;
  const detailHistogramShade = histogramSvg(detail.habitat_histogram.shade.map((b) => ({ label: SHADE_LABEL[b.level], value: b.count })));
  const detailHistogramCond  = histogramSvg(detail.habitat_histogram.condition.map((b) => ({ label: b.key, value: b.count })));
  const galleryHtml = detailSig.items.slice(0, 16).map((s) => {
    const m = mediaById.get(s.media_id);
    return `<div class="tile" title="${fmtDT(s.detected_at)} · ${(s.detection.confidence * 100).toFixed(0)}%">${renderTile(m?.uri || `tile://${s.media_id}`)}</div>`;
  }).join('');
  const weatherRows = detailSig.items.slice(0, 8).map((s) => `
    <tr>
      <td>${fmtDT(s.detected_at)}</td>
      <td>${s.weather.condition.replace('_', ' ')}</td>
      <td>${s.weather.temp_c.toFixed(1)}°C</td>
      <td>${s.weather.humidity_pct}%</td>
      <td>${s.weather.cloud_cover_pct}%</td>
      <td>${s.sun.phase.replace('_', ' ')}</td>
      <td>${SHADE_LABEL[s.computed_shade_level]}</td>
    </tr>`).join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>PlantDex · Static Snapshot</title>
<style>${css}
/* Snapshot-specific tweaks: shrink the side rail label, drop the Leaflet stage */
.app-shell { grid-template-columns: 220px 1fr; }
.static-map { padding: 0; }
.snapshot-banner { padding: 8px 14px; background: #1f2a24; color: var(--ink-1); font-family: var(--font-mono); font-size: 11px; letter-spacing: 1px; text-transform: uppercase; border-bottom: 1px solid var(--line); }
</style>
</head>
<body>
<div class="snapshot-banner">Static snapshot · rendered ${new Date().toISOString().slice(0, 16).replace('T', ' ')}Z · no live server, no JS</div>
<div class="app-shell">
  <header class="topbar">
    <div class="brand">PlantDex <small>v0.1 · field build</small></div>
    <nav><a href="#" class="active">Dashboard</a></nav>
    <div class="spacer"></div>
    <div class="session-pill">16 tools · MCP live</div>
  </header>
  <aside>
    <div class="filter-rail">
      <div><h3>Search</h3><input placeholder="Goldenrod, chanterelle…" style="background:var(--bg-2); color:var(--ink-0); border:1px solid var(--line); border-radius:6px; padding:8px; width:100%;" /></div>
      <div><h3>Type</h3><div class="cluster">${['flowering','foliage','fungus','fauna','lichen','moss','grass'].map((t) => `<span class="chip">${t}</span>`).join('')}</div></div>
      <div><h3>Rarity</h3><div class="cluster">${['common','uncommon','rare','legendary'].map((r) => `<span class="chip">${r}</span>`).join('')}</div></div>
      <div><h3>Shade tolerance</h3><div class="cluster">${[0,1,2,3,4].map((s) => `<span class="chip">${s === 0 ? '0 sun' : s === 4 ? '4 deep' : s}</span>`).join('')}</div></div>
      <div><h3>Date range</h3><div class="stack"><label class="mono muted" style="font-size:10px;">FROM</label><input type="date" /><label class="mono muted" style="font-size:10px;">TO</label><input type="date" /></div></div>
    </div>
  </aside>
  <main class="content">
    <h1 class="page-title">Field dashboard</h1>

    <div class="dashboard-grid">
      <div class="stats stats-strip">
        <div class="kpi"><div class="k">Species discovered</div><div class="v">${stats.species_discovered}</div><div class="sub">across the property</div></div>
        <div class="kpi"><div class="k">Sightings · 24h</div><div class="v">${stats.sightings_24h}</div><div class="sub">new detections</div></div>
        <div class="kpi"><div class="k">Active jobs</div><div class="v">${stats.active_jobs}</div><div class="sub">processing now</div></div>
        <div class="kpi"><div class="k">Sun phase</div><div class="v">${PHASE_LABEL[stats.current_sun_phase]}</div><div class="sub">at primary location</div></div>
      </div>

      <div class="live panel">
        <div class="panel-header">
          <div class="label">01 / LIVE FEED</div>
          <div class="title">Model processing</div>
          <div class="row" style="margin-left:auto;"><span class="mono muted" style="font-size:11px;">snapshot · ${jobs.length} jobs</span></div>
        </div>
        <div class="panel-body no-pad"><div class="feed-list">${liveRows}</div></div>
      </div>

      <div class="dex panel">
        <div class="panel-header">
          <div class="label">02 / PLANTDEX</div>
          <div class="title">Discovered species</div>
          <div class="muted mono" style="margin-left:auto; font-size:11px;">${sp.length} species</div>
        </div>
        <div class="panel-body" style="padding:var(--space-4)"><div class="dex-grid">${dexTiles}</div></div>
      </div>

      <div class="map panel">
        <div class="panel-header">
          <div class="label">03 / SIGHTINGS MAP</div>
          <div class="title">Geo-pinned detections</div>
          <div class="muted mono" style="margin-left:auto; font-size:11px;">${sight.length} markers</div>
        </div>
        <div class="panel-body no-pad static-map">${staticMapSvg(sight, collections.locations, spById)}</div>
      </div>

      <div class="time panel">
        <div class="panel-header">
          <div class="label">04 / TIMELINE</div>
          <div class="title">Capture history · by sun phase</div>
        </div>
        <div class="panel-body"><div class="timeline">${timeline}</div></div>
      </div>
    </div>

    <h1 class="page-title" style="margin-top:var(--space-6)">Species detail · No.${pad(detail.dex_number)} ${escapeHtml(detail.common_name)}</h1>
    <div class="species-page">
      <div class="species-hero">
        <div class="img">${renderTile(detailHeroUri, { width: 320, height: 240, accent: speciesAccent(detail.type) })}</div>
        <div class="meta">
          <div class="dex-num">No. ${pad(detail.dex_number)} · ${detail.rarity}</div>
          <h1>${escapeHtml(detail.common_name)}</h1>
          <div class="latin">${escapeHtml(detail.latin_name)}</div>
          <div class="cluster" style="margin-top:6px;">
            ${detail.type.map((t) => `<span class="badge ${t}">${t}</span>`).join('')}
            <span class="rarity-chip ${detail.rarity}">${detail.rarity}</span>
          </div>
          <dl class="species-stats">
            <dt>Shade tolerance</dt><dd>${detail.shade_tolerance} / 4<br><span class="mono muted" style="font-size:10px;">${SHADE_LABEL[detail.shade_tolerance]}</span></dd>
            <dt>Substrate</dt><dd>${(detail.preferred_substrate || ['—']).join(', ')}</dd>
            <dt>Bloom window</dt><dd>${detail.bloom_window ? `DOY ${detail.bloom_window.start_doy}–${detail.bloom_window.end_doy}` : '—'}</dd>
            <dt>Height</dt><dd>${detail.height_range_cm ? `${detail.height_range_cm[0]}–${detail.height_range_cm[1]} cm` : '—'}</dd>
            <dt>First seen</dt><dd>${fmtDT(detail.first_seen_at)}</dd>
            <dt>Last seen</dt><dd>${fmtDT(detail.last_seen_at)}</dd>
            <dt>Sightings</dt><dd>${detail.sighting_count}</dd>
          </dl>
        </div>
      </div>

      <div class="species-body">
        <section class="panel">
          <div class="panel-header"><div class="label">A</div><div class="title">Habitat distribution</div></div>
          <div class="panel-body"><div class="row" style="gap:32px; align-items:flex-start;">
            <div style="flex:1; min-width:200px;"><h3 class="mono muted" style="font-size:10px; letter-spacing:1px;">SHADE LEVEL</h3>${detailHistogramShade}</div>
            <div style="flex:1; min-width:200px;"><h3 class="mono muted" style="font-size:10px; letter-spacing:1px;">WEATHER</h3>${detailHistogramCond}</div>
          </div></div>
        </section>
        <section class="panel">
          <div class="panel-header"><div class="label">B</div><div class="title">Gallery (${detailSig.items.length})</div></div>
          <div class="panel-body"><div class="gallery">${galleryHtml || '<div class="empty">No sightings yet.</div>'}</div></div>
        </section>
        <section class="panel">
          <div class="panel-header"><div class="label">C</div><div class="title">Weather at sightings</div></div>
          <div class="panel-body">
            <table class="weather-table">
              <thead><tr><th>When</th><th>Condition</th><th>Temp</th><th>Humidity</th><th>Clouds</th><th>Sun phase</th><th>Shade</th></tr></thead>
              <tbody>${weatherRows || '<tr><td colspan="7" class="empty">No weather data.</td></tr>'}</tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  </main>
</div>
</body>
</html>`;

  fs.writeFileSync(OUT_HTML, html);
  console.log('wrote', OUT_HTML, '(' + (html.length / 1024).toFixed(1) + ' KiB)');
}

function histogramSvg(rows) {
  if (!rows.length) return '<div class="empty">No data.</div>';
  const max = Math.max(1, ...rows.map((r) => r.value));
  const W = 280, H = 130, padL = 56, padB = 18;
  const bw = (W - padL - 6) / rows.length - 6;
  return `<svg class="histogram" viewBox="0 0 ${W} ${H}">${rows.map((r, i) => {
    const h = (H - padB) * (r.value / max);
    const x = padL + i * (bw + 6);
    const y = (H - padB) - h;
    return `<g><rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="2"/>
      <text x="${x + bw / 2}" y="${H - 4}" text-anchor="middle">${escapeHtml(r.label)}</text>
      <text x="${x + bw / 2}" y="${y - 4}" text-anchor="middle" fill="#A8B6AC">${r.value}</text></g>`;
  }).join('')}</svg>`;
}

// ---------------------------------------------------------------------------
(async () => {
  await renderMarkdown();
  await renderHtml();
})();
