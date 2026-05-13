import { streamJobs, listSightings, listMedia, listSpecies } from '../api/endpoints.js';
import { pushLiveEvent, getState, subscribe } from '../state.js';
import { renderTile } from '../lib/tile.js';
import { fmtTime, relativeTime } from '../lib/format.js';

export async function mountLiveFeed(host) {
  host.classList.add('panel');
  host.innerHTML = `
    <div class="panel-header">
      <div class="label">01 / LIVE FEED</div>
      <div class="title">Model processing</div>
      <div class="row" style="margin-left:auto;">
        <span class="spinner" data-k="spin"></span>
        <span class="mono muted" data-k="status" style="font-size:11px;">connecting…</span>
      </div>
    </div>
    <div class="panel-body no-pad">
      <div class="feed-list" data-k="list"></div>
    </div>
  `;

  // Build lookup maps so feed rows can be enriched without per-row fetches.
  const [media, sp, sig] = await Promise.all([listMedia(), listSpecies(), listSightings()]);
  const mediaById    = new Map(media.items.map((m) => [m.id, m]));
  const speciesById  = new Map(sp.items.map((s) => [s.id, s]));
  const sightingToSp = new Map(sig.items.map((s) => [s.id, s.species_id]));

  const list = host.querySelector('[data-k="list"]');
  const status = host.querySelector('[data-k="status"]');
  const spin = host.querySelector('[data-k="spin"]');

  function render() {
    const events = getState().liveEvents;
    if (!events.length) {
      list.innerHTML = `<div class="empty">Waiting for processing events…</div>`;
      return;
    }
    list.innerHTML = events.slice(0, 12).map((e) => rowHtml(e, mediaById, speciesById, sightingToSp)).join('');
  }
  const unsub = subscribe(render);
  render();

  const close = streamJobs((kind, data) => {
    pushLiveEvent({ kind, ...data, at: data.at || new Date().toISOString() });
    status.textContent = kind === 'progress' ? 'live · streaming' : 'snapshot loaded';
    if (kind === 'progress') spin.style.opacity = '1';
  });

  return () => { close(); unsub(); };
}

function rowHtml(evt, mediaById, speciesById, sightingToSp) {
  const job = evt.job;
  const mid = job.source_media_ids?.[0];
  const m = mid && mediaById.get(mid);
  const uri = m?.uri || `tile://${mid || job.id}`;
  const cls = job.status === 'running' ? 'live' : job.status;
  const pills = (job.produced_sighting_ids || []).slice(0, 3).map((sid) => {
    const spId = sightingToSp.get(sid);
    const sp = spId && speciesById.get(spId);
    if (!sp) return '';
    return `<span class="badge ${sp.type[0]}">${sp.common_name}</span>`;
  }).join('');
  const progressBar = (job.status === 'running' || job.status === 'queued')
    ? `<div class="progress" style="margin-top:6px;"><div class="bar" style="width:${job.progress_pct ?? 0}%"></div></div>` : '';
  return `
    <div class="feed-row ${cls}">
      <div class="thumb">${renderTile(uri)}</div>
      <div class="meta">
        <div class="top">
          <span class="status-dot"></span>
          <span>${job.status.toUpperCase()}</span>
          <span>·</span>
          <span>${fmtTime(evt.at)} (${relativeTime(evt.at)})</span>
        </div>
        <div class="pills">${pills || `<span class="muted mono" style="font-size:11px;">${job.source_media_ids?.length ?? 0} media in batch</span>`}</div>
        ${progressBar}
      </div>
      <div class="conf mono">${job.progress_pct != null ? job.progress_pct.toFixed(0) + '%' : ''}</div>
    </div>
  `;
}

