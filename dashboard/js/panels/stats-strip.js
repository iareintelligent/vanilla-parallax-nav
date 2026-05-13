import { getStatsSummary } from '../api/endpoints.js';

const PHASE_LABEL = {
  night: 'Night', dawn: 'Dawn',
  golden_am: 'Golden (AM)', midday: 'Midday',
  golden_pm: 'Golden (PM)', dusk: 'Dusk'
};

export async function mountStatsStrip(host) {
  host.classList.add('stats-strip');
  host.innerHTML = `
    <div class="kpi"><div class="k">Species discovered</div><div class="v" data-k="species">—</div><div class="sub" data-k="species_sub">across the property</div></div>
    <div class="kpi"><div class="k">Sightings · 24h</div><div class="v" data-k="sightings">—</div><div class="sub" data-k="sightings_sub">new detections</div></div>
    <div class="kpi"><div class="k">Active jobs</div><div class="v" data-k="jobs">—</div><div class="sub" data-k="jobs_sub">processing now</div></div>
    <div class="kpi"><div class="k">Sun phase</div><div class="v" data-k="phase">—</div><div class="sub" data-k="phase_sub">at primary location</div></div>
  `;

  const refresh = async () => {
    try {
      const data = await getStatsSummary();
      host.querySelector('[data-k="species"]').textContent   = data.species_discovered;
      host.querySelector('[data-k="sightings"]').textContent = data.sightings_24h;
      host.querySelector('[data-k="jobs"]').textContent      = data.active_jobs;
      host.querySelector('[data-k="phase"]').textContent     = PHASE_LABEL[data.current_sun_phase] || data.current_sun_phase;
    } catch (e) { console.error(e); }
  };
  await refresh();
  const t = setInterval(refresh, 15000);
  return () => clearInterval(t);
}
