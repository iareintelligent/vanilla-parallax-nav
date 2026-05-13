// Tiny fetch wrapper. API base resolves from <meta name="api-base"> or window.PLANTDEX_API,
// defaulting to "/api" so the dashboard works when served by the bundled webservice.
const meta = document.querySelector('meta[name="api-base"]');
export const BASE = (window.PLANTDEX_API || (meta && meta.content) || '/api').replace(/\/$/, '');

export async function get(path, params) {
  const url = new URL(BASE + path, window.location.origin);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v == null || v === '') continue;
      url.searchParams.set(k, v);
    }
  }
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} on ${url.pathname}`);
  return res.json();
}

export async function post(path, body) {
  const res = await fetch(BASE + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} on ${path}`);
  return res.json();
}

export function sse(path, params, onEvent) {
  const url = new URL(BASE + path, window.location.origin);
  if (params) for (const [k, v] of Object.entries(params)) if (v != null) url.searchParams.set(k, v);
  const es = new EventSource(url.toString());
  es.addEventListener('job',      (e) => onEvent('job', JSON.parse(e.data)));
  es.addEventListener('progress', (e) => onEvent('progress', JSON.parse(e.data)));
  return () => es.close();
}
