// Synthesizes an inline SVG "specimen tile" deterministically from a media URI like
// "tile://med_00041?palette=dappled&seed=42.s". Used as a stand-in for real screenshots.

const PALETTES = {
  open:    ['#3F5B30', '#6B8C42', '#C8E26A', '#F2B14B'],
  sparse:  ['#33483B', '#587259', '#A9C29E', '#E1D26B'],
  dappled: ['#1C2A21', '#446246', '#88B077', '#D6E68C'],
  closed:  ['#0E1A14', '#1F3424', '#3C5A3B', '#7BA56B']
};

function hash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paletteFromUri(uri) {
  try {
    const u = new URL(uri.replace('tile://', 'http://x/'));
    const p = u.searchParams.get('palette') || 'dappled';
    return PALETTES[p] || PALETTES.dappled;
  } catch {
    return PALETTES.dappled;
  }
}

// Renders an SVG markup string. Caller can drop it into innerHTML.
export function renderTile(uri, { width = 200, height = 150, accent } = {}) {
  const [a, b, c, d] = paletteFromUri(uri);
  const seed = hash(uri || 'x');
  const r = rng(seed);
  const stops = [];
  // Layered organic shapes
  const layers = 6 + Math.floor(r() * 4);
  for (let i = 0; i < layers; i++) {
    const cx = r() * width;
    const cy = r() * height;
    const rr = 20 + r() * 60;
    const fill = [a, b, c, d, accent || c][Math.floor(r() * 5)];
    const op = (0.35 + r() * 0.4).toFixed(2);
    stops.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rr.toFixed(1)}" fill="${fill}" opacity="${op}" />`);
  }
  // Vertical stems for foliage feel
  const stems = 3 + Math.floor(r() * 5);
  let stemsSvg = '';
  for (let i = 0; i < stems; i++) {
    const x = (i + r() * 0.6) * (width / stems);
    const y1 = height;
    const y2 = height * (0.3 + r() * 0.5);
    stemsSvg += `<line x1="${x.toFixed(1)}" y1="${y1}" x2="${(x + (r() - 0.5) * 14).toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${b}" stroke-width="${(1 + r() * 1.5).toFixed(1)}" opacity="0.6" />`;
  }
  return `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="bg${seed}" cx="50%" cy="35%" r="80%">
        <stop offset="0%" stop-color="${b}" stop-opacity="0.9" />
        <stop offset="100%" stop-color="${a}" stop-opacity="1" />
      </radialGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#bg${seed})" />
    ${stops.join('')}
    ${stemsSvg}
  </svg>`;
}

// Color-by-species-type accent for variation.
const TYPE_ACCENT = {
  flowering: '#F49AC2',
  foliage:   '#6FCF7A',
  fungus:    '#C48A4E',
  fauna:     '#E26A6A',
  lichen:    '#9BD3A8',
  moss:      '#4FA37A',
  grass:     '#C8E26A'
};

export function speciesAccent(types) {
  if (!types || !types.length) return '#6FCF7A';
  return TYPE_ACCENT[types[0]] || '#6FCF7A';
}
