# PlantDex Dashboard

Pokédex-style interactive mockup for a "tuned-model" plant identification pipeline.
Vanilla HTML/CSS/JS — no framework, no build step.

## Run

```bash
cd ../server && npm install && npm start
# -> http://localhost:8787/dashboard/
```

The webservice serves both the static dashboard (`/dashboard/`) and its own data
(`/api/*` REST, `/mcp` Streamable HTTP). Every REST endpoint has a 1:1 MCP tool
with identical payload — verify with `npm run smoke` in `../server`.

## Layout

```
index.html              Shell, hash router mount, CDN: Leaflet, Google Fonts
assets/css/             Design tokens, base, components, page layouts
js/main.js              Boot; mounts panels per route
js/router.js            Hash-based SPA router
js/state.js             Tiny reactive store (filters, selection, live events)
js/api/                 Fetch wrapper + 1 named export per REST endpoint
js/panels/              live-feed, plantdex-grid, sightings-map, timeline, filters, stats-strip
js/pages/species-detail Per-species detail (gallery, histogram, weather table)
js/lib/                 format helpers, SVG specimen-tile renderer
data/                   Mock JSON (also served by webservice — regenerate with `cd ../server && npm run generate-mocks`)
```

## Visual system

Field-guide-meets-Pokédex: deep-forest background (`#0E1411`), lichen-green
accent (`#C8E26A`), per-type badge palette, Fraunces (display) + Inter (body)
+ JetBrains Mono (badges/numerics). Tokens live in `assets/css/tokens.css`.

## API base

`<meta name="api-base">` or `window.PLANTDEX_API` overrides the default `/api`.
Useful when deploying the dashboard separately from the webservice.
