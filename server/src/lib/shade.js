const SunCalc = require('suncalc');

const CANOPY = { open: 0, sparse: 1, dappled: 2, closed: 3 };

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const deg2rad = (d) => d * Math.PI / 180;

function pickPhase(date, t) {
  const ms = date.getTime();
  if (ms < t.dawn.getTime() || ms > t.dusk.getTime())  return 'night';
  if (ms < t.sunriseEnd.getTime())                      return 'dawn';
  if (ms < t.goldenHourEnd.getTime())                   return 'golden_am';
  if (ms < t.goldenHour.getTime())                      return 'midday';
  if (ms < t.sunsetStart.getTime())                     return 'golden_pm';
  return 'dusk';
}

function computeSun(lat, lon, at) {
  const d = new Date(at);
  const pos   = SunCalc.getPosition(d, lat, lon);
  const times = SunCalc.getTimes(d, lat, lon);
  return {
    at: typeof at === 'string' ? at : d.toISOString(),
    azimuth_deg:  +(((pos.azimuth * 180 / Math.PI) + 180 + 360) % 360).toFixed(2),
    altitude_deg: +(pos.altitude * 180 / Math.PI).toFixed(2),
    phase: pickPhase(d, times),
    golden_hour_am: { start: times.sunriseEnd.toISOString(), end: times.goldenHourEnd.toISOString() },
    golden_hour_pm: { start: times.goldenHour.toISOString(), end: times.sunsetStart.toISOString() }
  };
}

function goldenHours(lat, lon, date) {
  const d = typeof date === 'string' ? new Date(date) : date;
  const t = SunCalc.getTimes(d, lat, lon);
  return {
    am: { start: t.sunriseEnd.toISOString(), end: t.goldenHourEnd.toISOString() },
    pm: { start: t.goldenHour.toISOString(), end: t.sunsetStart.toISOString() }
  };
}

function computeShade({ sun, canopy_hint = 'open', terrain_slope_deg = 0, terrain_aspect_deg = 180 }) {
  const solar = clamp01(Math.sin(deg2rad(Math.max(sun.altitude_deg, 0))));
  const aspectDelta = Math.abs(((sun.azimuth_deg - terrain_aspect_deg + 540) % 360) - 180);
  const aspectFactor = (180 - aspectDelta) / 180;
  const slopeFactor  = 1 - (terrain_slope_deg / 90) * (1 - aspectFactor);
  const canopyAtten  = (CANOPY[canopy_hint] ?? 0) * 0.28;
  const light = clamp01(solar * slopeFactor * (1 - canopyAtten));
  return Math.round((1 - light) * 4);
}

module.exports = { computeSun, computeShade, goldenHours, CANOPY };
