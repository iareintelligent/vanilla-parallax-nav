export function relativeTime(iso) {
  if (!iso) return '—';
  const then = new Date(iso).getTime();
  const now = Date.now();
  const s = Math.max(0, Math.round((now - then) / 1000));
  if (s < 60)         return `${s}s ago`;
  if (s < 3600)       return `${Math.round(s / 60)}m ago`;
  if (s < 86400)      return `${Math.round(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.round(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function fmtTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function fmtDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function fmtDoy(doy) {
  if (doy == null) return '—';
  const d = new Date(2025, 0, doy);
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function fmtAzimuth(deg) {
  if (deg == null) return '—';
  const dirs = ['N','NE','E','SE','S','SW','W','NW'];
  const idx  = Math.round(((deg % 360) / 45)) % 8;
  return `${deg.toFixed(0)}° ${dirs[idx]}`;
}

export function pad(n, w = 3) {
  return String(n).padStart(w, '0');
}
