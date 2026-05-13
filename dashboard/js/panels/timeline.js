import { getTimeline, listMedia, getSunPosition } from '../api/endpoints.js';
import { fmtDate, fmtTime, fmtAzimuth } from '../lib/format.js';

const PHASE_ORDER = ['dawn','golden_am','midday','golden_pm','dusk','night'];
const PHASE_LABEL = { dawn: 'Dawn', golden_am: 'Golden AM', midday: 'Midday', golden_pm: 'Golden PM', dusk: 'Dusk', night: 'Night' };

export async function mountTimeline(host) {
  host.classList.add('panel');
  host.innerHTML = `
    <div class="panel-header">
      <div class="label">04 / TIMELINE</div>
      <div class="title">Capture history</div>
      <div class="cluster" style="margin-left:auto;">
        <button class="chip on" data-grp="sun_phase">By sun phase</button>
        <button class="chip" data-grp="day">By day</button>
      </div>
    </div>
    <div class="panel-body">
      <div class="timeline" data-k="time"></div>
      <div class="empty" data-k="empty" style="display:none">No media in range.</div>
    </div>
  `;

  const wrap = host.querySelector('[data-k="time"]');
  const empty = host.querySelector('[data-k="empty"]');
  let mode = 'sun_phase';

  // Earliest date in the data → today; pull from listMedia for true range.
  const media = await listMedia();
  if (!media.items.length) { empty.style.display = 'block'; return () => {}; }
  const dates = media.items.map((m) => m.captured_at).sort();
  const from = dates[0];
  const to   = dates[dates.length - 1];

  // For 'day' mode, we'll need a per-media sun phase for tint. Compute once.
  const sunCache = new Map();
  async function phaseFor(m) {
    const k = `${m.location.lat},${m.location.lon},${m.captured_at}`;
    if (sunCache.has(k)) return sunCache.get(k);
    const s = await getSunPosition({ lat: m.location.lat, lon: m.location.lon, at: m.captured_at });
    sunCache.set(k, s.phase);
    return s.phase;
  }

  async function refresh() {
    const data = await getTimeline({ from, to, group_by: mode });
    if (!data.buckets.length) { empty.style.display = 'block'; wrap.innerHTML = ''; return; }
    empty.style.display = 'none';
    const html = await Promise.all(data.buckets.map(async (b) => laneHtml(b, mode, phaseFor)));
    wrap.innerHTML = html.join('');
  }

  host.querySelectorAll('[data-grp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.grp;
      host.querySelectorAll('[data-grp]').forEach((b) => b.classList.toggle('on', b === btn));
      refresh();
    });
  });
  await refresh();
  return () => {};
}

async function laneHtml(bucket, mode, phaseFor) {
  const label = mode === 'sun_phase' ? (PHASE_LABEL[bucket.key] || bucket.key) : fmtDate(bucket.key + 'T12:00:00Z');
  const start = bucket.media.reduce((m, x) => Math.min(m, Date.parse(x.captured_at)), Infinity);
  const end   = bucket.media.reduce((m, x) => Math.max(m, Date.parse(x.captured_at)), -Infinity);
  const span = Math.max(1, end - start);
  const chips = await Promise.all(bucket.media.map(async (m) => {
    const phase = mode === 'sun_phase' ? bucket.key : await phaseFor(m);
    const pct = ((Date.parse(m.captured_at) - start) / span) * 100;
    return `<div class="chip-media phase-${phase}" style="left: calc(${pct}% - 7px)"
              title="${fmtTime(m.captured_at)} · ${PHASE_LABEL[phase] || phase}"></div>`;
  }));
  return `
    <div class="swimlane">
      <div class="lane-key">${label}<br><span class="mono muted" style="font-size:10px;">${bucket.media.length} media</span></div>
      <div class="lane-track">${chips.join('')}</div>
    </div>
  `;
}
