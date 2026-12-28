/**
 * Builds config/mountain-weather/snow-depth-stations.json from the NOHRSC catalog and snow measured bindings.
 * Run: node scripts/mountain-weather/build-snow-depth-stations.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/mountain-weather/snow-nohrsc-station-catalog.json'), 'utf8'));
const bindings = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/mountain-weather/snow-measured-bindings.json'), 'utf8'));
const scan = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/mountain-weather/snow-scan-stations.json'), 'utf8'));
const SKIP = new Set(['KMWN', 'MMNV1', 'LBKV1', 'MMSV1']);

const meta = new Map();
for (const place of Object.values(bindings.places)) {
  for (const m of place.measured ?? []) {
    if (!meta.has(m.stationId)) meta.set(m.stationId, m);
  }
}

function inferState(id, name, lon) {
  if (id.startsWith('NY-') || name.includes(', NY')) return 'NY';
  if (id.startsWith('NH-') || name.includes(', NH')) return 'NH';
  if (id.startsWith('VT-') || name.includes(', VT')) return 'VT';
  if (id.startsWith('ME-') || name.includes(', ME')) return 'ME';
  if (id.startsWith('MA-') || name.includes(', MA')) return 'MA';
  if (id.startsWith('CT-') || name.includes(', CT')) return 'CT';
  // NWS location ids end in a state code: RANM1 is Maine, PTBN3 is New Hampshire.
  const byId = { N6: 'NY', V1: 'VT', N3: 'NH', M1: 'ME', M3: 'MA', C3: 'CT', N4: 'NJ', P1: 'PA' }[id.length === 5 ? id.slice(3) : ''];
  if (byId) return byId;
  if (lon > -74.5) return 'NY';
  if (lon > -72.5) return 'VT';
  return 'NH';
}

const stations = {};
for (const [id, m] of meta) {
  if (SKIP.has(id)) continue;
  const c = catalog.stations[id];
  if (!c) throw new Error(`Missing catalog row for ${id}`);
  const name = c.name || m.stationName;
  stations[id] = {
    source: c.source,
    name,
    state: inferState(id, name, c.lon),
    tag: m.kind === 'summit' ? 'Summit' : 'Weather station',
    elevationFt: c.elevationFt ?? m.stationElevationFt ?? null,
    lat: c.lat,
    lon: c.lon,
    manual: c.source === 'COCORAHS',
  };
}
for (const s of scan.stations) {
  const stationId = `SCAN-${s.sitenum}`;
  stations[stationId] = {
    source: 'NRCS',
    name: `${s.name} (SCAN #${s.sitenum})`,
    state: 'VT',
    tag: 'Mountainside',
    elevationFt: s.elevationFt,
    lat: s.lat,
    lon: s.lon,
    manual: false,
    sitenum: s.sitenum,
    siteUrl: s.siteUrl,
    triplet: s.triplet,
  };
}
stations['MANSFIELD-HYD'] = {
  source: 'NWS_HYD',
  name: 'Mount Mansfield snow stake',
  state: 'VT',
  tag: 'Summit',
  elevationFt: 3891,
  lat: 44.52472,
  lon: -72.81528,
  manual: false,
  approximate: true,
  note: 'Pin matches MMNV1; exact stake coordinates unverified',
};

const out = {
  version: 1,
  skipDupes: [...SKIP],
  ruleSummary:
    'Snow-depth and specialty stations for Live/Snow. NOHRSC/CoCoRaHS from snow measured bindings; SCAN and Mansfield HYD added by hand.',
  stations,
};
fs.writeFileSync(path.join(ROOT, 'config/mountain-weather/snow-depth-stations.json'), `${JSON.stringify(out, null, 2)}\n`);
console.log('Wrote', Object.keys(stations).length, 'stations');