# PlantDex — Field Dashboard (static snapshot)

Snapshot of `http://localhost:8787/dashboard/` rendered from the bundled mock data. Same JSON the webservice serves over `/api` and the embedded MCP server exposes as tools.

## Top bar

```
  PlantDex  v0.1 · field build      [ Dashboard ]                              16 tools · MCP live
```

## Stats strip

| Species discovered | Sightings · 24h | Active jobs | Sun phase |
| ---: | ---: | ---: | :---: |
| 16 | 0 | 2 | Night |

## Filter rail (left)

- **Search**: free-text on common + latin name
- **Type chips**: flowering · foliage · fungus · fauna · lichen · moss · grass
- **Rarity chips**: common · uncommon · rare · legendary
- **Shade tolerance**: 0 (full sun) … 4 (deep shade)
- **Date range**: FROM / TO
- **Reset filters**

## Live feed (panel 01)

Streams `/jobs/stream` (SSE). Snapshot of the 8 most-recent processing events:

| Status | Job | When | Source media | Sightings produced | Progress |
| --- | --- | --- | --- | --- | --- |
| QUEUED | `job_00018` | 2026-05-13 17:58Z | 2 | (2 media in batch) | 0% |
| RUNNING | `job_00017` | 2026-05-13 17:57Z | 2 | (2 media in batch) | 42% |
| DONE | `job_00001` | 2026-05-05 14:45Z | 1 | Sugar Maple Sapling, Big Bluestem, Reindeer Lichen | 100% |
| DONE | `job_00007` | 2026-04-05 11:42Z | 4 | Reindeer Lichen, Sugar Maple Sapling, Lion's Mane | 100% |
| DONE | `job_00019` | 2026-04-02 17:17Z | 1 | Common Milkweed | 100% |
| DONE | `job_00006` | 2026-02-26 14:30Z | 2 | Eastern Chipmunk, Turkey Tail, Sphagnum Moss | 100% |
| DONE | `job_00013` | 2026-02-23 09:27Z | 3 | Sphagnum Moss, Big Bluestem, Eastern Bluebird | 100% |
| DONE | `job_00009` | 2026-01-27 15:31Z | 1 | Reindeer Lichen, Sphagnum Moss, Eastern Bluebird | 100% |

## PlantDex grid (panel 02)

16 species, sorted by dex number. Tile shows a synthesized SVG specimen, dex no., rarity bar, common + latin name, type badges, sighting count.

| # | Name | Latin | Types | Rarity | Shade | Sightings | Last seen |
| ---: | --- | --- | --- | --- | :---: | ---: | --- |
| 001 | White Trillium | *Trillium grandiflorum* | flowering, foliage | rare | 3 | 1 | 2025-04-23 |
| 002 | Wood Anemone | *Anemone quinquefolia* | flowering | uncommon | 3 | 1 | 2025-04-23 |
| 003 | Common Milkweed | *Asclepias syriaca* | flowering | common | 1 | 1 | 2026-04-02 |
| 004 | Wild Bergamot | *Monarda fistulosa* | flowering | common | 1 | 2 | 2025-08-15 |
| 005 | Cardinal Flower | *Lobelia cardinalis* | flowering | rare | 2 | 1 | 2025-12-29 |
| 006 | Canada Goldenrod | *Solidago canadensis* | flowering, foliage | common | 1 | 1 | 2025-07-08 |
| 007 | Ostrich Fern | *Matteuccia struthiopteris* | foliage | uncommon | 4 | 7 | 2026-02-23 |
| 008 | Sugar Maple Sapling | *Acer saccharum* | foliage | common | 4 | 10 | 2026-05-05 |
| 009 | Chanterelle | *Cantharellus cibarius* | fungus | uncommon | 4 | 1 | 2025-11-17 |
| 010 | Turkey Tail | *Trametes versicolor* | fungus | common | 4 | 10 | 2026-04-05 |
| 011 | Lion's Mane | *Hericium erinaceus* | fungus | legendary | 4 | 3 | 2026-04-05 |
| 012 | Reindeer Lichen | *Cladonia rangiferina* | lichen | uncommon | 2 | 9 | 2026-05-05 |
| 013 | Sphagnum Moss | *Sphagnum cymbifolium* | moss | uncommon | 3 | 9 | 2026-04-05 |
| 014 | Big Bluestem | *Andropogon gerardii* | grass | uncommon | 0 | 5 | 2026-05-05 |
| 015 | Eastern Chipmunk | *Tamias striatus* | fauna | common | 3 | 5 | 2026-02-26 |
| 016 | Eastern Bluebird | *Sialia sialis* | fauna | rare | 1 | 10 | 2026-02-26 |

## Sightings map (panel 03)

Leaflet + OSM, dark-tinted. 76 markers across 8 named locations, color-coded by primary species type.

### Back Field  `(43.6532, -79.3832)`  · canopy: open · slope 3° aspect 195°

4 sightings:

- 2025-04-23 12:09Z · **White Trillium** · 90% · partly_cloudy, 16.0°C · sun Midday · shade Shaded
- 2025-04-23 12:09Z · **Eastern Bluebird** · 74% · clear, 24.9°C · sun Midday · shade Shaded
- 2025-04-23 12:09Z · **Eastern Chipmunk** · 76% · overcast, 15.5°C · sun Midday · shade Shaded
- 2025-04-23 12:08Z · **Wood Anemone** · 98% · overcast, 12.2°C · sun Midday · shade Shaded

### Creekside  `(43.6541, -79.3851)`  · canopy: dappled · slope 12° aspect 80°

1 sighting:

- 2025-07-23 13:52Z · **Reindeer Lichen** · 80% · rain, 12.4°C · sun Midday · shade Shaded

### Cedar Grove  `(43.6519, -79.3848)`  · canopy: closed · slope 6° aspect 10°

16 sightings:

- 2026-04-05 11:55Z · **Sphagnum Moss** · 82% · partly_cloudy, 19.9°C · sun Midday · shade Deep shade
- 2026-04-05 11:55Z · **Reindeer Lichen** · 74% · rain, 9.4°C · sun Midday · shade Deep shade
- 2026-04-05 11:55Z · **Turkey Tail** · 80% · clear, 19.8°C · sun Midday · shade Deep shade
- 2026-04-05 11:46Z · **Sugar Maple Sapling** · 75% · partly_cloudy, 14.7°C · sun Midday · shade Deep shade
- 2026-04-05 11:46Z · **Sphagnum Moss** · 76% · clear, 17.3°C · sun Midday · shade Deep shade
- 2026-04-05 11:44Z · **Reindeer Lichen** · 77% · partly_cloudy, 22.5°C · sun Midday · shade Deep shade
- 2026-04-05 11:43Z · **Lion's Mane** · 97% · overcast, 15.6°C · sun Midday · shade Deep shade
- 2026-04-05 11:43Z · **Sugar Maple Sapling** · 74% · fog, 11.5°C · sun Midday · shade Deep shade
- … and 8 more

### North Meadow  `(43.6557, -79.382)`  · canopy: open · slope 2° aspect 180°

9 sightings:

- 2025-12-01 15:10Z · **Lion's Mane** · 81% · overcast, 14.6°C · sun Midday · shade Shaded
- 2025-12-01 15:10Z · **Ostrich Fern** · 80% · rain, 11.7°C · sun Midday · shade Shaded
- 2025-12-01 15:10Z · **Reindeer Lichen** · 85% · partly_cloudy, 18.4°C · sun Midday · shade Shaded
- 2025-12-01 15:09Z · **Ostrich Fern** · 86% · clear, 14.6°C · sun Midday · shade Shaded
- 2025-12-01 15:09Z · **Turkey Tail** · 74% · overcast, 15.0°C · sun Midday · shade Shaded
- 2025-12-01 15:09Z · **Eastern Chipmunk** · 89% · clear, 14.1°C · sun Midday · shade Shaded
- 2025-12-01 15:08Z · **Big Bluestem** · 90% · partly_cloudy, 19.0°C · sun Midday · shade Shaded
- 2025-12-01 15:07Z · **Sugar Maple Sapling** · 80% · rain, 9.4°C · sun Midday · shade Shaded
- … and 1 more

### Pine Stand  `(43.6528, -79.387)`  · canopy: closed · slope 4° aspect 270°

3 sightings:

- 2026-04-02 17:18Z · **Common Milkweed** · 92% · overcast, 10.2°C · sun Midday · shade Deep shade
- 2025-12-29 10:45Z · **Cardinal Flower** · 84% · overcast, 18.9°C · sun Night · shade Deep shade
- 2025-07-08 11:04Z · **Canada Goldenrod** · 92% · overcast, 16.4°C · sun Midday · shade Deep shade

### Old Stone Wall  `(43.6537, -79.3812)`  · canopy: sparse · slope 1° aspect 180°

16 sightings:

- 2026-05-05 14:46Z · **Reindeer Lichen** · 79% · rain, 12.8°C · sun Midday · shade Partial
- 2026-05-05 14:46Z · **Big Bluestem** · 78% · overcast, 15.2°C · sun Midday · shade Partial
- 2026-05-05 14:46Z · **Sugar Maple Sapling** · 85% · partly_cloudy, 12.6°C · sun Midday · shade Partial
- 2026-02-26 14:34Z · **Eastern Bluebird** · 82% · overcast, 15.9°C · sun Midday · shade Shaded
- 2026-02-26 14:34Z · **Sphagnum Moss** · 83% · clear, 19.8°C · sun Midday · shade Shaded
- 2026-02-26 14:34Z · **Turkey Tail** · 83% · clear, 18.9°C · sun Midday · shade Shaded
- 2026-02-26 14:31Z · **Eastern Chipmunk** · 97% · partly_cloudy, 19.3°C · sun Midday · shade Shaded
- 2026-02-23 09:29Z · **Eastern Chipmunk** · 73% · clear, 24.3°C · sun Night · shade Deep shade
- … and 8 more

### Pond Edge  `(43.6549, -79.3839)`  · canopy: sparse · slope 8° aspect 160°

5 sightings:

- 2025-12-10 10:28Z · **Sugar Maple Sapling** · 73% · clear, 15.5°C · sun Night · shade Deep shade
- 2025-12-10 10:28Z · **Turkey Tail** · 77% · fog, 11.6°C · sun Night · shade Deep shade
- 2025-12-10 10:28Z · **Ostrich Fern** · 77% · overcast, 17.7°C · sun Night · shade Deep shade
- 2025-12-10 10:25Z · **Turkey Tail** · 76% · overcast, 17.2°C · sun Night · shade Deep shade
- 2025-12-10 10:25Z · **Sphagnum Moss** · 95% · rain, 9.4°C · sun Night · shade Deep shade

### Greenhouse Path  `(43.6534, -79.3823)`  · canopy: dappled · slope 2° aspect 220°

22 sightings:

- 2026-01-18 11:30Z · **Eastern Bluebird** · 91% · fog, 10.6°C · sun Night · shade Deep shade
- 2026-01-12 07:40Z · **Big Bluestem** · 74% · rain, 10.7°C · sun Night · shade Deep shade
- 2026-01-12 07:37Z · **Turkey Tail** · 96% · partly_cloudy, 16.6°C · sun Night · shade Deep shade
- 2026-01-12 07:37Z · **Lion's Mane** · 89% · overcast, 12.2°C · sun Night · shade Deep shade
- 2026-01-12 07:37Z · **Eastern Bluebird** · 74% · overcast, 15.3°C · sun Night · shade Deep shade
- 2025-11-17 18:46Z · **Turkey Tail** · 85% · clear, 17.1°C · sun Midday · shade Shaded
- 2025-11-17 18:45Z · **Eastern Bluebird** · 74% · fog, 10.2°C · sun Midday · shade Shaded
- 2025-11-17 18:45Z · **Chanterelle** · 75% · rain, 9.3°C · sun Midday · shade Shaded
- … and 14 more

## Timeline (panel 04)

Horizontal swimlanes; each chip tinted by the sun phase of the capture.

### Group by sun phase

| Phase | Media | Distribution |
| --- | ---: | --- |
| Dawn | 0 | · |
| Golden AM | 0 | · |
| Midday | 33 | █████████████████ |
| Golden PM | 0 | · |
| Dusk | 0 | · |
| Night | 11 | ██████ |

### Group by day (top 10 most-active dates)

| Date | Media |
| --- | ---: |
| 2025-08-15 | 4 |
| 2025-11-17 | 4 |
| 2025-12-01 | 4 |
| 2026-04-05 | 4 |
| 2026-05-13 | 4 |
| 2025-06-23 | 3 |
| 2026-02-23 | 3 |
| 2025-03-22 | 2 |
| 2025-04-23 | 2 |
| 2025-12-10 | 2 |

## Species detail (`/species/spc_0011`)

Clicking a dex tile opens its detail page. Example: the rarest find on the property.

### No.011 · **Lion's Mane**
*Hericium erinaceus*

- **Type**: fungus
- **Rarity**: legendary
- **Shade tolerance**: 4 — Deep shade
- **Substrate**: wounded hardwood (beech, oak)
- **Height**: 8–25 cm
- **Bloom window**: —
- **First seen**: 2025-12-01 15:10Z
- **Last seen**: 2026-04-05 11:43Z
- **Sightings**: 3

**Habitat — shade level histogram**

| Level | Label | Count |
| ---: | --- | ---: |
| 0 | Full sun | 0 |
| 1 | Bright | 0 |
| 2 | Partial | 0 |
| 3 | Shaded | 1 |
| 4 | Deep shade | 2 |

**Habitat — weather condition histogram**

| Condition | Count |
| --- | ---: |
| overcast | 3 |

**Gallery** — 3 media tiles (synthesized SVG specimens):

- 2026-04-05 11:43Z · Cedar Grove · 97% · sun Midday, shade Deep shade · overcast 15.6°C
- 2026-01-12 07:37Z · Greenhouse Path · 89% · sun Night, shade Deep shade · overcast 12.2°C
- 2025-12-01 15:10Z · North Meadow · 81% · sun Midday, shade Shaded · overcast 14.6°C

## Visual system

- Background `#0E1411`, panels `#16201B`, cards `#1E2A24`
- Accent (CTAs, live pulse, rarity bar uncommon): `#C8E26A` (lichen green)
- Golden-hour accent: `#F2B14B`
- Type badge palette: flowering pink, foliage green, fungus tan, fauna red, lichen mint, moss teal, grass lime
- Rarity colors: common `#A8B6AC`, uncommon `#6FCF7A`, rare `#B79CFF`, legendary `#FFD66B` with glow
- Fonts: **Fraunces** (display serif), **Inter** (body), **JetBrains Mono** (badges, dex numbers)
- Panel chrome: 1px line, 12px radius, mono micro-label "01 / LIVE FEED" header

## API surface

All 16 REST endpoints are mirrored 1:1 as MCP tools at `/mcp` (Streamable HTTP). Payloads are byte-identical between surfaces.

```
GET  /api/species                       -> list_species
GET  /api/species/:id                   -> get_species
GET  /api/species/:id/sightings         -> list_species_sightings
GET  /api/sightings                     -> list_sightings
GET  /api/sightings/:id                 -> get_sighting
GET  /api/media                         -> list_media
POST /api/media                         -> submit_media
GET  /api/jobs/:id                      -> get_job
GET  /api/jobs/stream  (SSE)            -> stream_jobs
GET  /api/timeline                      -> get_timeline
GET  /api/map/markers                   -> get_map_markers
GET  /api/weather                       -> get_weather
GET  /api/sun                           -> get_sun_position
GET  /api/sun/golden-hours              -> get_golden_hours
GET  /api/search                        -> search
GET  /api/stats/summary                 -> get_stats_summary
```

