/**
 * Builds config/mountain-weather/road-stations.json: the state road weather stations (RWIS) in Vermont, New Hampshire
 * and Maine, as New England Compass publishes them. Run it when Compass adds or retires a station.
 *
 *   npx tsx scripts/mountain-weather/build-road-stations.ts
 *
 * What is a station here: a Compass record of type VaisalaNavigator or NtcipRwis that is online. Compass also lists
 * "VirtualRwis" records ("District 1", "Addison County"); those are not instruments and are left out.
 *
 * Ids: a station we already had through NWS (same sensor, within 0.3 mi) keeps its NWS id and name, and its page,
 * and now reads from Compass (NWS fills only gust, humidity and wind direction). A new one is `NEC-<compass id>`.
 * Once a station is in the file, its id, name and nwsId are kept on later runs. Elevation is the USGS ground
 * elevation at the feed's coordinates (Compass publishes none).
 */
import fs from 'node:fs';
import path from 'node:path';
import { XMLParser } from 'fast-xml-parser';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT = path.join(ROOT, 'config/mountain-weather/road-stations.json');
const EXISTING_CONFIG = path.join(ROOT, 'config/mountain-weather/conditions-stations.json');
const UA = 'bannquet-road-stations (non-commercial hiking site)';
const FEED = 'https://nec-por.ne-compass.com/NEC.XmlDataPortal/api/c2c';
const NETWORKS = [
  { network: 'Vermont', state: 'VT' },
  { network: 'NewHampshire', state: 'NH' },
  { network: 'Maine', state: 'ME' },
] as const;

type Entry = {
  compassId: string;
  network: string;
  state: string;
  name: string;
  roadway: string | null;
  lat: number;
  lon: number;
  elevationFt: number | null;
  /** The NWS station id this same sensor was read through before, if any. Its gust, humidity and direction fill gaps. */
  nwsId?: string;
};

/** Maine's record names are too varied to parse; named by hand. */
const MAINE: Record<string, string> = {
  '77': 'Soucey (Route 11)',
  '667': 'Etna (I-95)',
  '962': 'Clifton (Route 9)',
  '964': 'Monson (Route 6)',
  '1224': 'Ludlow (I-95)',
  '1225': 'Wesley (Route 9)',
  '1226': 'Waldoboro (Route 1)',
  '1227': 'Fryeburg (Route 302)',
  '1228': 'Sandy River (Route 4)',
  '1229': 'Fort Fairfield (Route 1A)',
  '1230': 'Alfred (Route 202)',
  '1254': 'Whiting (Route 1)',
  '1255': 'Perry (Route 1)',
  '1257': 'Brewer (I-395)',
};

const title = (s: string) =>
  s
    .toLowerCase()
    .replace(/\bst\.(?=\w)/g, 'st. ')
    .replace(/(^|[\s-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase())
    .replace(/\bSt\. /g, 'St. ')
    .replace(/\s+/g, ' ')
    .trim();

/** "VT-11" and "US-4" read "Route 11" and "Route 4" (as the stations we already had were named); interstates and turnpikes stay. */
function roadWords(roadway: string | null): string | null {
  if (!roadway) return null;
  const m = roadway.match(/^(?:VT|US|NH|ME)-(\w+)$/);
  return m ? `Route ${m[1]}` : roadway;
}

function nameFor(entry: { compassId: string; state: string; rawName: string; roadway: string | null }): string {
  if (entry.state === 'ME') return MAINE[entry.compassId] ?? title(entry.rawName);
  const road = roadWords(entry.roadway);
  let place: string;
  if (entry.state === 'NH') {
    const after = entry.rawName.split(' - ')[1];
    place = (after ?? entry.rawName).replace(/\s+/g, ' ').trim();
  } else {
    // Vermont: "VT-11 WINHALL" is the road, then the place.
    place = title(entry.rawName.replace(/^[A-Z]{1,2}-\w+\s+/, ''));
  }
  return road ? `${place} (${road})` : place;
}

async function getText(url: string): Promise<string> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30_000) });
      if (res.ok) return await res.text();
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
  }
  throw new Error(`could not read ${url}`);
}

async function groundElevationFt(lat: number, lon: number): Promise<number | null> {
  const url = `https://epqs.nationalmap.gov/v1/json?x=${lon}&y=${lat}&units=Feet&wkid=4326&includeDate=false`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (res.ok) {
        const v = ((await res.json()) as { value?: number }).value;
        if (typeof v === 'number' && v > -100) return Math.round(v);
      }
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
  }
  return null;
}

const miles = (a: number, b: number, c: number, d: number) => {
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
  return 7917.5 * Math.asin(Math.sqrt(h));
};

async function main() {
  const prior: { stations: Record<string, Entry> } = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { stations: {} };
  const byCompass = new Map(Object.entries(prior.stations).map(([id, e]) => [e.compassId, { id, e }]));

  // The NWS road stations we read before this file existed: matched to Compass by location, first run only.
  const config = JSON.parse(fs.readFileSync(EXISTING_CONFIG, 'utf8')) as { extraNws: Record<string, { name?: string; state?: string }> };
  const locations = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/mountain-weather/station-locations.json'), 'utf8')).stations as Record<string, { lat: number; lon: number }>;
  const oldNws = Object.entries(config.extraNws).filter(([id, v]) => id !== 'note' && v.name && locations[id]);

  const parser = new XMLParser({ ignoreAttributes: false, removeNSPrefix: true });
  const stations: Record<string, Entry> = {};
  const used = new Set<string>();
  for (const { network, state } of NETWORKS) {
    const xml = await getText(`${FEED}?networks=${network}&dataTypes=essData`);
    const doc = parser.parse(xml) as { status?: { essData?: { net?: { ess?: unknown } } } };
    const rows = doc.status?.essData?.net?.ess;
    type Ess = { '@_id': string; type?: string; status?: string; name?: string; lat?: string; lon?: string; equipLoc?: { roadway?: string } };
    const list = (Array.isArray(rows) ? rows : rows ? [rows] : []) as Ess[];
    for (const r of list) {
      const compassId = String(r['@_id']);
      if (!['VaisalaNavigator', 'NtcipRwis'].includes(r.type ?? '') || r.status !== 'Device Online') continue;
      const lat = Number(r.lat) / 1e6;
      const lon = Number(r.lon) / 1e6;
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      const roadway: string | null = r.equipLoc?.roadway ? String(r.equipLoc.roadway) : null;
      const known = byCompass.get(compassId);
      let id = known?.id;
      let name = known?.e.name;
      let nwsId = known?.e.nwsId;
      if (!id) {
        const match = oldNws.find(([nid]) => !used.has(nid) && miles(lat, lon, locations[nid].lat, locations[nid].lon) < 0.3);
        if (match) {
          id = match[0];
          name = match[1].name!;
          nwsId = match[0];
          used.add(match[0]);
        } else {
          id = `NEC-${compassId}`;
        }
      }
      name ??= nameFor({ compassId, state, rawName: String(r.name ?? ''), roadway });
      stations[id] = { compassId, network, state, name, roadway, lat, lon, elevationFt: known?.e.elevationFt ?? null, ...(nwsId ? { nwsId } : {}) };
    }
  }

  // Elevations for the stations that have none yet, eight lookups at a time (the service answers slowly).
  const todo = Object.values(stations).filter((e) => e.elevationFt === null);
  let next = 0;
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      while (next < todo.length) {
        const entry = todo[next++];
        entry.elevationFt = await groundElevationFt(entry.lat, entry.lon);
      }
    }),
  );

  // Names must be unique: a second "Milton" on the same turnpike gets its mile marker.
  const seen = new Map<string, string[]>();
  for (const [id, e] of Object.entries(stations)) seen.set(e.name, [...(seen.get(e.name) ?? []), id]);
  for (const [name, ids] of seen) if (ids.length > 1) for (const id of ids) stations[id].name = name.replace(' (', ` ${stations[id].compassId} (`);

  const sorted = Object.fromEntries(Object.entries(stations).sort(([, a], [, b]) => a.state.localeCompare(b.state) || a.name.localeCompare(b.name)));
  fs.writeFileSync(
    OUT,
    JSON.stringify(
      {
        note: 'Generated by scripts/mountain-weather/build-road-stations.ts from the New England Compass feed (state DOT road weather stations: VTrans, NHDOT, MaineDOT). id is the NWS id for a station we read through NWS before, else NEC-<compass id>. nwsId: the same sensor via NWS, which fills only gust, humidity and wind direction. elevationFt is USGS ground elevation at the published coordinates.',
        stations: sorted,
      },
      null,
      2,
    ) + '\n',
  );
  const matched = Object.values(sorted).filter((e) => e.nwsId).length;
  console.log(`${Object.keys(sorted).length} road stations (${matched} switched from NWS); missing elevation: ${Object.entries(sorted).filter(([, e]) => e.elevationFt === null).map(([id]) => id).join(' ') || 'none'}`);
  for (const [id, e] of Object.entries(sorted)) console.log(`${id.padEnd(9)} ${e.state} ${e.name.padEnd(44)} ${String(e.elevationFt).padStart(5)} ft  ${e.roadway ?? ''}`);
}

void main();
