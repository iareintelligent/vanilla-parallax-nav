// Minimal reactive store. Panels subscribe to slices and re-render on change.
const listeners = new Set();
const state = {
  filters: {
    type: null,           // 'flowering' | 'foliage' | ...
    rarity: null,         // 'common' | ...
    location_id: null,
    shade_min: null,
    shade_max: null,
    from: null,
    to: null,
    q: ''
  },
  selectedSpeciesId: null,
  selectedSightingId: null,
  liveEvents: []          // most-recent first
};

function shallowEq(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (const k of ka) if (a[k] !== b[k]) return false;
  return true;
}

export function getState() { return state; }
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function notify() { for (const fn of listeners) fn(state); }

export function setFilter(patch) {
  const next = { ...state.filters, ...patch };
  if (shallowEq(state.filters, next)) return;
  state.filters = next;
  notify();
}

export function selectSpecies(id) {
  if (state.selectedSpeciesId === id) return;
  state.selectedSpeciesId = id;
  notify();
}

export function pushLiveEvent(evt) {
  state.liveEvents = [evt, ...state.liveEvents].slice(0, 30);
  notify();
}
