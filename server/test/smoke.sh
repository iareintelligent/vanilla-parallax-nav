#!/usr/bin/env bash
# Hits every REST endpoint and the matching MCP tool, asserting both surfaces return identical payloads.
set -euo pipefail

BASE="${BASE:-http://localhost:8787}"
ID_SP=$(curl -fsS "$BASE/api/species?limit=1" | python3 -c "import json,sys; print(json.load(sys.stdin)['items'][0]['id'])")
ID_SIG=$(curl -fsS "$BASE/api/sightings?species_id=$ID_SP" | python3 -c "import json,sys; print(json.load(sys.stdin)['items'][0]['id'])")

mcp_call() {
  local name="$1" args="$2"
  curl -sS -X POST "$BASE/mcp" \
    -H 'content-type: application/json' \
    -H 'accept: application/json, text/event-stream' \
    -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/call\",\"params\":{\"name\":\"$name\",\"arguments\":$args}}" \
    | grep -E '^data:' | sed 's/^data: //' \
    | python3 -c "import json,sys; r=json.loads(sys.stdin.read())['result']['structuredContent']; print(json.dumps(r, sort_keys=True))"
}

rest_call() {
  curl -fsS "$BASE/api$1" | python3 -c "import json,sys; print(json.dumps(json.load(sys.stdin), sort_keys=True))"
}

check() {
  local label="$1" rest_path="$2" tool="$3" args="$4"
  local r m
  r=$(rest_call "$rest_path")
  m=$(mcp_call "$tool" "$args")
  if [ "$r" = "$m" ]; then
    echo "  ✓ $label"
  else
    echo "  ✗ $label"
    diff <(echo "$r" | python3 -m json.tool) <(echo "$m" | python3 -m json.tool) | head -20
    return 1
  fi
}

echo "Smoke testing against $BASE (species=$ID_SP, sighting=$ID_SIG)"

check "list_species"           "/species?limit=3"                  "list_species"           '{"limit":3}'
check "get_species"             "/species/$ID_SP"                    "get_species"            "{\"id\":\"$ID_SP\"}"
check "list_species_sightings"  "/species/$ID_SP/sightings"          "list_species_sightings" "{\"id\":\"$ID_SP\"}"
check "list_sightings"          "/sightings?species_id=$ID_SP"       "list_sightings"         "{\"species_id\":\"$ID_SP\"}"
check "get_sighting"            "/sightings/$ID_SIG"                 "get_sighting"           "{\"id\":\"$ID_SIG\"}"
check "list_media"              "/media"                             "list_media"             '{}'
check "get_weather"             "/weather?lat=43.65&lon=-79.38&at=2026-05-13T17:00:00Z" "get_weather" '{"lat":43.65,"lon":-79.38,"at":"2026-05-13T17:00:00Z"}'
check "get_sun_position"        "/sun?lat=43.65&lon=-79.38&at=2026-05-13T17:00:00Z"     "get_sun_position" '{"lat":43.65,"lon":-79.38,"at":"2026-05-13T17:00:00Z"}'
check "get_golden_hours"        "/sun/golden-hours?lat=43.65&lon=-79.38&date=2026-05-13" "get_golden_hours" '{"lat":43.65,"lon":-79.38,"date":"2026-05-13"}'
check "get_timeline"            "/timeline?from=2025-01-01&to=2026-12-31&group_by=sun_phase" "get_timeline" '{"from":"2025-01-01","to":"2026-12-31","group_by":"sun_phase"}'
check "get_map_markers"         "/map/markers?bbox=-80,43,-79,44"    "get_map_markers"        '{"bbox":"-80,43,-79,44"}'
check "search"                  "/search?q=golden"                   "search"                 '{"q":"golden"}'
check "get_stats_summary"       "/stats/summary"                     "get_stats_summary"      '{}'

echo "All matched ✓"
