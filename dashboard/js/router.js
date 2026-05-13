// Minimal hash router. Routes: #/ (dashboard), #/species/:id, #/map, #/timeline
const handlers = [];

export function route(pattern, fn) {
  // pattern uses :name for params
  const re = new RegExp('^' + pattern.replace(/:[a-z_]+/g, '([^/]+)') + '$');
  const keys = (pattern.match(/:[a-z_]+/g) || []).map((k) => k.slice(1));
  handlers.push({ re, keys, fn });
}

export function start(rootEl) {
  const dispatch = () => {
    const hash = window.location.hash.replace(/^#/, '') || '/';
    for (const h of handlers) {
      const m = hash.match(h.re);
      if (m) {
        const params = Object.fromEntries(h.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
        rootEl.replaceChildren();
        h.fn(rootEl, params);
        updateNav(hash);
        return;
      }
    }
    rootEl.replaceChildren(Object.assign(document.createElement('div'),
      { className: 'empty', textContent: 'No route matches ' + hash }));
  };
  window.addEventListener('hashchange', dispatch);
  dispatch();
}

function updateNav(hash) {
  document.querySelectorAll('.topbar nav a').forEach((a) => {
    const href = a.getAttribute('href').replace(/^#/, '');
    const match = href === '/' ? hash === '/' : hash.startsWith(href);
    a.classList.toggle('active', match);
  });
}

export function go(path) {
  window.location.hash = path;
}
