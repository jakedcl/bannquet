/**
 * Builds config/mountain-weather/station-locations.json: where every station is, as its own
 * operator or relay publishes it. Nothing is estimated here.
 *
 *   npx tsx scripts/mountain-weather/build-station-locations.ts
 *
 * Where each location comes from (the `basis` on every entry):
 *   NWS station record      api.weather.gov/stations/<id>
 *   Mesonet station record  Mount Washington Observatory Regional Mesonet, /stations
 *   NY Mesonet site record  api.nysmesonet.org geojson
 *   IEM station record      mesonet.agron.iastate.edu/api/1/station (observers, road stations, anything NWS lacks)
 *   Owner-listed            the station owner's own public page (Ambient Weather devices)
 *   Compass station record  state road weather stations: New England Compass's own coordinates; ground elevation from USGS
 *
 * Stations no feed locates are listed by hand in station-locations-hand.json, or reported as missing.
 */
import fs from 'node:fs';
import path from 'node:path';
import { buildStationDirectoryFromConfigs } from '../../src/lib/mountain-weather/station-directory-build';
import type { StationEntry } from '../../src/lib/mountain-weather/station-directory';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT = path.join(ROOT, 'config/mountain-weather/station-locations.json');
const HAND = path.join(ROOT, 'config/mountain-weather/station-locations-hand.json');
const UA = 'bannquet-station-locations (non-commercial hiking site)';
const FT_PER_M = 3.28084;

type Located = { lat: number; lon: number; elevationFt: number | null; basis: string };

async function getJson(url: string): Promise<unknown> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(20_000) });
      if (res.status === 404) return null;
      if (res.ok) return await res.json();
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
  }
  return null;
}

const round = (n: number) => Math.round(n * 1e5) / 1e5;
const feet = (m: unknown) => (typeof m === 'number' && Number.isFinite(m) ? Math.round(m * FT_PER_M) : null);
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

async function nwsLocation(id: string): Promise<Located | null> {
  const doc = (await getJson(`https://api.weather.gov/stations/${id}`)) as {
    geometry?: { coordinates?: number[] };
    properties?: { elevation?: { value?: number } };
  } | null;
  const c = doc?.geometry?.coordinates;
  if (!c || num(c[0]) === null || num(c[1]) === null) return null;
  return { lat: round(c[1]), lon: round(c[0]), elevationFt: feet(doc?.properties?.elevation?.value), basis: 'NWS station record' };
}

async function iemLocation(id: string, network?: string): Promise<Located | null> {
  const doc = (await getJson(`https://mesonet.agron.iastate.edu/api/1/station/${id}.json`)) as {
    data?: Array<{ id: string; network: string; latitude: number; longitude: number; elevation: number }>;
  } | null;
  const rows = doc?.data ?? [];
  const row = (network ? rows.find((r) => r.network === network) : null) ?? rows[0];
  if (!row || num(row.latitude) === null || num(row.longitude) === null) return null;
  return { lat: round(row.latitude), lon: round(row.longitude), elevationFt: feet(row.elevation), basis: 'IEM station record' };
}

async function mesonetTable(): Promise<Map<string, Located>> {
  const doc = (await getJson('https://xmountwashington.appspot.com/api/v2/stations')) as Array<{
    stationId: string;
    metadata?: { latitude?: number; longitude?: number; elevationMasl?: number };
  }> | null;
  const out = new Map<string, Located>();
  for (const row of doc ?? []) {
    const m = row.metadata;
    if (num(m?.latitude) === null || num(m?.longitude) === null) continue;
    out.set(row.stationId, { lat: round(m!.latitude!), lon: round(m!.longitude!), elevationFt: feet(m?.elevationMasl), basis: 'Mesonet station record' });
  }
  return out;
}

async function nysMesonetTable(): Promise<Map<string, Located>> {
  const doc = (await getJson('https://api.nysmesonet.org/meta/geoinfo/index.php/geojson/nysm')) as {
    features?: Array<{ properties?: { stid?: string; lat?: number; lon?: number; elev?: number } }>;
  } | null;
  const out = new Map<string, Located>();
  for (const f of doc?.features ?? []) {
    const p = f.properties;
    if (!p?.stid || num(p.lat) === null || num(p.lon) === null) continue;
    out.set(p.stid, { lat: round(p.lat!), lon: round(p.lon!), elevationFt: feet(p.elev), basis: 'NY Mesonet site record' });
  }
  return out;
}

async function ambientLocation(slug: string): Promise<Located | null> {
  const doc = (await getJson(`https://lightning.ambientweather.net/devices?public.slug=${slug}`)) as {
    data?: Array<{ info?: { coords?: { coords?: { lat?: number; lon?: number }; elevation?: number } } }>;
  } | null;
  const c = doc?.data?.[0]?.info?.coords;
  if (num(c?.coords?.lat) === null || num(c?.coords?.lon) === null) return null;
  return { lat: round(c!.coords!.lat!), lon: round(c!.coords!.lon!), elevationFt: feet(c?.elevation), basis: 'Owner-listed (Ambient Weather)' };
}

function roadTable(): Map<string, Located> {
  const file = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/mountain-weather/road-stations.json'), 'utf8')) as {
    stations: Record<string, { lat: number; lon: number; elevationFt: number | null }>;
  };
  return new Map(
    Object.entries(file.stations).map(([id, s]) => [id, { lat: round(s.lat), lon: round(s.lon), elevationFt: s.elevationFt, basis: 'Compass station record' }] as const),
  );
}

async function locate(entry: StationEntry, mwo: Map<string, Located>, nysm: Map<string, Located>, road: Map<string, Located>): Promise<Located | null> {
  switch (entry.source) {
    case 'COMPASS':
      return road.get(entry.id) ?? null;
    case 'NWS':
      return (await nwsLocation(entry.id)) ?? (await iemLocation(entry.id));
    case 'MWO':
      return mwo.get(entry.id) ?? null;
    case 'NYSM':
      return nysm.get(entry.id) ?? null;
    case 'OBSERVER':
      return entry.coop ? iemLocation(entry.coop.id, entry.coop.network) : null;
    case 'AMBIENT':
      return entry.slug ? ambientLocation(entry.slug) : null;
    default:
      return null;
  }
}

async function main() {
  const [mwo, nysm] = await Promise.all([mesonetTable(), nysMesonetTable()]);
  const road = roadTable();
  const hand = JSON.parse(fs.readFileSync(HAND, 'utf8')) as { stations: Record<string, unknown>; none: Record<string, string> };
  const entries = buildStationDirectoryFromConfigs();
  const stations: Record<string, Located> = {};
  const missing: string[] = [];
  for (const entry of entries) {
    if (hand.stations[entry.id] || hand.none[entry.id]) continue;
    const found = await locate(entry, mwo, nysm, road);
    if (found) {
      // A feed's elevation that disagrees with the vetted one in the directory by over 300 ft is not published
      // (NWS lists Greenville, NY at 234 ft; USGS ground elevation, kept in station-bindings.json, is 746 ft).
      if (found.elevationFt !== null && entry.elevationFt !== null && Math.abs(found.elevationFt - entry.elevationFt) > 300) {
        console.log(`dropped elevation for ${entry.id}: feed ${found.elevationFt} ft, directory ${entry.elevationFt} ft`);
        found.elevationFt = null;
      }
      stations[entry.id] = found;
    } else missing.push(entry.id);
  }
  const sorted = Object.fromEntries(Object.entries(stations).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(
    OUT,
    JSON.stringify(
      {
        note: 'Generated by scripts/mountain-weather/build-station-locations.ts. Each location is as published by the named source; none is estimated. Stations no feed locates are in station-locations-hand.json.',
        stations: sorted,
      },
      null,
      2,
    ) + '\n',
  );
  console.log(`located ${Object.keys(stations).length} of ${entries.length} (${Object.keys(hand.stations).length} by hand)`);
  if (missing.length) console.log(`no location from any feed, and none in the hand file: ${missing.join(', ')}`);
}

void main();
