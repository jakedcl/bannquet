/**
 * Discovery only: which weather stations does Synoptic list in NY, VT, NH and ME that Bannquet does not already
 * have, and that would be useful to a place on the site. Nothing from Synoptic is shown on the site; this prints a
 * shortlist for a person to read.
 *
 *   SYNOPTIC_TOKEN=<your public token> npx tsx scripts/mountain-weather/synoptic-discovery.ts
 *
 * Needs internet and a Synoptic public token (customer.synopticdata.com, Data credentials, Create token). The token is
 * read from the environment and is never printed or written anywhere. Synoptic only accepts it as a `?token=` URL
 * parameter, which is why this runs on your own computer and not through the cloud session's proxy.
 *
 * A station is a candidate when it is active, is not one we already have (same id, or within 0.3 mi of one of ours),
 * and is within 10 mi of a place whose best pick today is more than 5 mi away or missing. Output: a plain table on
 * screen, and the full list in `synoptic-candidates.csv` at the repo root (git-ignored; delete it when done).
 */
import fs from 'node:fs';
import path from 'node:path';
import { allMountainPlaces } from '../../src/lib/mountain-weather/places';
import { milesBetween } from '../../src/lib/mountain-weather/geo-miles';
import { stationsForPlace } from '../../src/lib/mountain-weather/place-stations';
import { stationDirectory } from '../../src/lib/mountain-weather/station-directory';
import { stationLocation } from '../../src/lib/mountain-weather/station-locations';

const TOKEN = process.env.SYNOPTIC_TOKEN;
if (!TOKEN) {
  console.error('Set SYNOPTIC_TOKEN to your Synoptic public token (not the private key). See the header of this file.');
  process.exit(1);
}

type SynopticStation = {
  STID: string;
  NAME: string;
  STATE?: string;
  COUNTY?: string;
  LATITUDE: string;
  LONGITUDE: string;
  ELEVATION?: string; // feet
  MNET_ID?: string;
  STATUS?: string;
};

const SAME_SPOT_MILES = 0.3;
const NEAR_PLACE_MILES = 10;
const WEAK_PICK_MILES = 5;

async function fetchStations(): Promise<SynopticStation[]> {
  const url = new URL('https://api.synopticdata.com/v2/stations/metadata');
  url.searchParams.set('token', TOKEN as string);
  url.searchParams.set('state', 'ny,vt,nh,me');
  url.searchParams.set('status', 'active');
  url.searchParams.set('complete', '1');
  const res = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  const body = (await res.json()) as { SUMMARY?: { RESPONSE_MESSAGE?: string }; STATION?: SynopticStation[] };
  if (!res.ok || !body.STATION) {
    console.error(`Synoptic said: ${body.SUMMARY?.RESPONSE_MESSAGE ?? res.status}`);
    process.exit(1);
  }
  return body.STATION;
}

async function fetchNetworkNames(ids: string[]): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  if (ids.length === 0) return names;
  const url = new URL('https://api.synopticdata.com/v2/networks');
  url.searchParams.set('token', TOKEN as string);
  url.searchParams.set('id', ids.join(','));
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    const body = (await res.json()) as { MNET?: Array<{ ID: string; LONGNAME?: string; SHORTNAME?: string }> };
    for (const net of body.MNET ?? []) names.set(String(net.ID), net.LONGNAME ?? net.SHORTNAME ?? String(net.ID));
  } catch {
    /* network names are a nicety */
  }
  return names;
}

const csv = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;

async function main() {
  const stations = await fetchStations();
  console.log(`Synoptic lists ${stations.length} active stations in NY, VT, NH and ME.`);

  const ours = stationDirectory()
    .map((s) => ({ id: s.id.toUpperCase(), loc: stationLocation(s.id) }))
    .filter((s): s is { id: string; loc: NonNullable<ReturnType<typeof stationLocation>> } => s.loc !== null);
  const ourIds = new Set(ours.map((s) => s.id));

  // Places that could use a better station: nothing within 5 mi today.
  const weak = allMountainPlaces()
    .map((place) => {
      const picks = stationsForPlace(place);
      const best = [...picks.atPlace, picks.closestInElevation, picks.nearest]
        .filter((l): l is NonNullable<typeof l> => l !== null)
        .reduce((min, l) => Math.min(min, l.distanceMi), Infinity);
      return { place, best };
    })
    .filter((row) => row.best > WEAK_PICK_MILES);
  console.log(`${weak.length} of ${allMountainPlaces().length} places have no station within ${WEAK_PICK_MILES} mi today.`);

  const rows: Array<{ s: SynopticStation; place: string; miles: number; lowerFt: number | null; placeBest: number }> = [];
  for (const s of stations) {
    const lat = Number(s.LATITUDE);
    const lon = Number(s.LONGITUDE);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    if (ourIds.has(s.STID.toUpperCase())) continue;
    if (ours.some((o) => milesBetween(lat, lon, o.loc.lat, o.loc.lon) <= SAME_SPOT_MILES)) continue;
    const elev = s.ELEVATION ? Number(s.ELEVATION) : null;
    let best: { place: string; miles: number; lowerFt: number | null; placeBest: number } | null = null;
    for (const { place, best: placeBest } of weak) {
      const miles = milesBetween(place.lat, place.lng, lat, lon);
      if (miles > NEAR_PLACE_MILES || miles >= placeBest) continue;
      if (!best || miles < best.miles) {
        best = {
          place: place.name,
          miles,
          lowerFt: place.elevationFt !== null && elev !== null && Number.isFinite(elev) ? Math.round(place.elevationFt - elev) : null,
          placeBest,
        };
      }
    }
    if (best) rows.push({ s, ...best });
  }
  rows.sort((a, b) => a.miles - b.miles);

  const networks = await fetchNetworkNames([...new Set(rows.map((r) => r.s.MNET_ID).filter((v): v is string => Boolean(v)))]);
  const networkOf = (s: SynopticStation) => (s.MNET_ID ? networks.get(String(s.MNET_ID)) ?? `network ${s.MNET_ID}` : '');

  const out = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../synoptic-candidates.csv');
  fs.writeFileSync(
    out,
    ['stid,name,state,county,network,lat,lon,elevation_ft,for_place,miles_from_place,place_best_today_mi']
      .concat(
        rows.map((r) =>
          [r.s.STID, r.s.NAME, r.s.STATE, r.s.COUNTY, networkOf(r.s), r.s.LATITUDE, r.s.LONGITUDE, r.s.ELEVATION, r.place, r.miles.toFixed(1), Number.isFinite(r.placeBest) ? r.placeBest : 'none']
            .map(csv)
            .join(','),
        ),
      )
      .join('\n') + '\n',
  );

  console.log(`\n${rows.length} candidate stations (nearest first). Full list: ${out}\n`);
  for (const r of rows.slice(0, 60)) {
    const gap = r.lowerFt === null ? 'elev ?' : `${Math.abs(r.lowerFt).toLocaleString('en-US')} ft ${r.lowerFt >= 0 ? 'lower' : 'higher'}`;
    console.log(`${r.s.STID.padEnd(10)} ${r.s.NAME.slice(0, 34).padEnd(34)} ${networkOf(r.s).slice(0, 26).padEnd(26)} ${r.miles.toFixed(1).padStart(5)} mi from ${r.place} (${gap}; today ${Number.isFinite(r.placeBest) ? r.placeBest + ' mi' : 'none'})`);
  }
  if (rows.length > 60) console.log(`... and ${rows.length - 60} more in the CSV.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
