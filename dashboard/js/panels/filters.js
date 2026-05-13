import { getState, setFilter, subscribe } from '../state.js';

const TYPES   = ['flowering','foliage','fungus','fauna','lichen','moss','grass'];
const RARITY  = ['common','uncommon','rare','legendary'];

export async function mountFilters(host) {
  host.classList.add('filter-rail');
  host.innerHTML = `
    <div>
      <h3>Search</h3>
      <input type="search" placeholder="Goldenrod, chanterelle…" data-f="q"
             style="background:var(--bg-2); color:var(--ink-0); border:1px solid var(--line); border-radius:6px; padding:8px; width:100%; font-family:inherit;" />
    </div>
    <div>
      <h3>Type</h3>
      <div class="cluster" data-f="type">${TYPES.map((t) => `<button class="chip" data-v="${t}">${t}</button>`).join('')}</div>
    </div>
    <div>
      <h3>Rarity</h3>
      <div class="cluster" data-f="rarity">${RARITY.map((r) => `<button class="chip" data-v="${r}">${r}</button>`).join('')}</div>
    </div>
    <div>
      <h3>Shade tolerance</h3>
      <div class="cluster" data-f="shade">
        <button class="chip" data-v="0">0 sun</button>
        <button class="chip" data-v="1">1</button>
        <button class="chip" data-v="2">2</button>
        <button class="chip" data-v="3">3</button>
        <button class="chip" data-v="4">4 deep</button>
      </div>
    </div>
    <div>
      <h3>Date range</h3>
      <div class="stack">
        <label class="mono muted" style="font-size:10px;">FROM</label>
        <input type="date" data-f="from" />
        <label class="mono muted" style="font-size:10px;">TO</label>
        <input type="date" data-f="to" />
      </div>
    </div>
    <div>
      <button class="chip" data-action="reset" style="align-self:flex-start; color:var(--ink-1);">Reset filters</button>
    </div>
  `;

  host.querySelector('[data-f="q"]').addEventListener('input', (e) => {
    setFilter({ q: e.target.value.trim() });
  });

  host.querySelector('[data-f="type"]').addEventListener('click', (e) => {
    const btn = e.target.closest('button.chip'); if (!btn) return;
    const next = getState().filters.type === btn.dataset.v ? null : btn.dataset.v;
    setFilter({ type: next });
  });
  host.querySelector('[data-f="rarity"]').addEventListener('click', (e) => {
    const btn = e.target.closest('button.chip'); if (!btn) return;
    const next = getState().filters.rarity === btn.dataset.v ? null : btn.dataset.v;
    setFilter({ rarity: next });
  });
  host.querySelector('[data-f="shade"]').addEventListener('click', (e) => {
    const btn = e.target.closest('button.chip'); if (!btn) return;
    const v = Number(btn.dataset.v);
    const cur = getState().filters;
    if (cur.shade_min === v && cur.shade_max === v) setFilter({ shade_min: null, shade_max: null });
    else setFilter({ shade_min: v, shade_max: v });
  });
  host.querySelector('[data-f="from"]').addEventListener('change', (e) => setFilter({ from: e.target.value ? e.target.value + 'T00:00:00Z' : null }));
  host.querySelector('[data-f="to"]'  ).addEventListener('change', (e) => setFilter({ to:   e.target.value ? e.target.value + 'T23:59:59Z' : null }));

  host.querySelector('[data-action="reset"]').addEventListener('click', () => {
    setFilter({ type: null, rarity: null, shade_min: null, shade_max: null, from: null, to: null, q: '' });
    host.querySelector('[data-f="q"]').value = '';
    host.querySelector('[data-f="from"]').value = '';
    host.querySelector('[data-f="to"]').value = '';
  });

  const sync = () => {
    const f = getState().filters;
    host.querySelectorAll('[data-f="type"] .chip').forEach((b) => b.classList.toggle('on', b.dataset.v === f.type));
    host.querySelectorAll('[data-f="rarity"] .chip').forEach((b) => b.classList.toggle('on', b.dataset.v === f.rarity));
    host.querySelectorAll('[data-f="shade"] .chip').forEach((b) => b.classList.toggle('on', Number(b.dataset.v) === f.shade_min && Number(b.dataset.v) === f.shade_max));
  };
  const unsub = subscribe(sync);
  sync();
  return unsub;
}
