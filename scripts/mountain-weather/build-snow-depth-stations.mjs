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

const STATE_BY_PREFIX = /^(NY|NH|VT|ME|MA|CT)-/;
/** NWS five-character ids end in a state code. */
const STATE_BY_NWS_SUFFIX = { N6: 'NY', N3: 'NH', V1: 'VT', M1: 'ME', M3: 'MA', C3: 'CT' };
/** Ids with no state in them. */
const STATE_BY_ID = { BTV: 'VT' };

function stateFor(id) {
  const state = STATE_BY_ID[id] ?? STATE_BY_PREFIX.exec(id)?.[1] ?? (/^[A-Z]{3}[A-Z]\d$/.test(id) ? STATE_BY_NWS_SUFFIX[id.slice(3)] : undefined);
  if (!state) throw new Error(`No state for ${id}: add it by hand, do not guess from longitude`);
  return state;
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
    state: stateFor(id),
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