import bindingsJson from '../../../config/mountain-weather/station-bindings.json';
import configJson from '../../../config/mountain-weather/conditions-stations.json';
import roadJson from '../../../config/mountain-weather/road-stations.json';

/**
 * The weather stations the Stations and Extremes pages and the home ticker read, named
 * for where each one is. A reading is never attached to a peak it is only
 * the nearest station to. The names and exclusions are hand-kept in
 * config/mountain-weather/conditions-stations.json.
 */

/** Summit: on the summit. Mountainside: on a mountain, below the top. Airport and Weather station: towns, bases and valleys. Road: a state road weather station beside a highway. */
export type StationTag = 'Summit' | 'Mountainside' | 'Airport' | 'Weather station' | 'Road' | 'Camera';

/** Who the reading comes from: NWS, the Mount Washington Observatory mesonet (MWO), the New York State Mesonet (NYSM), the UAlbany Whiteface observatory (ASRC), or a public WeatherLink page (WEATHERLINK). COMPASS is a state DOT road weather station read through New England Compass. */
export type ConditionsSource = 'NWS' | 'MWO' | 'NYSM' | 'ASRC' | 'WEATHERLINK' | 'AMBIENT' | 'RESORT' | 'OBSERVER' | 'COMPASS';

export type ConditionsStation = {
  /** Where the reading comes from: the National Weather Service, the Mount Washington Observatory mesonet, or the New York State Mesonet. */
  source: ConditionsSource;
  stationId: string;
  /** What the reading is called: a town, or the mountain the station is on. */
  name: string;
  tag: StationTag;
  state: string;
  elevationFt: number | null;
};

type Config = {
  summit: string[];
  names: Record<string, string>;
  exclude: Record<string, string>;
  extraNws: Record<string, { name?: string; tag?: StationTag; state?: string; elevationFt?: number }>;
  mesonet: Record<string, { name?: string; tag?: StationTag }>;
  nysMesonet: Record<string, { name?: string; tag?: StationTag }>;
  asrc: Record<string, { name: string; tag: StationTag; state: string; elevationFt: number }>;
  weatherLink: Record<string, { shareId: string; name: string; tag: StationTag; state: string }>;
  ambient: Record<string, { slug: string; name: string; tag: StationTag; state: string }>;
  killington: Record<string, { resortName: string; name: string; tag: StationTag; state: string; elevationFt: number }>;
  cameras: Record<string, { name: string; state: string; elevationFt: number; url: string; about: string }>;
  observers: Record<string, { coopId: string; network: string; name: string; tag: StationTag; state: string; elevationFt: number | null }>;
};

type Bindings = {
  stations: Record<string, { name: string | null; network: string; state: string | null; elevationFt: number | null }>;
  places: Record<string, { observations: { stationId: string }[] }>;
};

type RoadFile = {
  stations: Record<
    string,
    { compassId: string; network: string; state: string; name: string; roadway: string | null; lat: number; lon: number; elevationFt: number | null; nwsId?: string }
  >;
};

const CONFIG = configJson as Config;
const ROADS = roadJson as RoadFile;
const BINDINGS = bindingsJson as unknown as Bindings;

/** Every station any place is bound to, before names and exclusions apply. */
export function boundStationIds(): string[] {
  const ids = new Set<string>();
  for (const place of Object.values(BINDINGS.places)) {
    for (const obs of place.observations) ids.add(obs.stationId);
  }
  return [...ids].sort();
}

export function isExcludedStation(stationId: string): boolean {
  return stationId in CONFIG.exclude;
}

export function stationTag(stationId: string, network: string | null): StationTag {
  if (CONFIG.summit.includes(stationId)) return 'Summit';
  return network === 'ASOS/AWOS airport' ? 'Airport' : 'Weather station';
}

/** Bound stations that have a name and are not excluded, plus the extra NWS stations in the config. */
export function conditionsStations(): ConditionsStation[] {
  const out: ConditionsStation[] = [];
  for (const stationId of boundStationIds()) {
    if (isExcludedStation(stationId)) continue;
    const name = CONFIG.names[stationId];
    const meta = BINDINGS.stations[stationId];
    if (!name || !meta) continue;
    out.push({
      source: 'NWS',
      stationId,
      name,
      tag: stationTag(stationId, meta.network),
      state: meta.state ?? '',
      elevationFt: meta.elevationFt,
    });
  }
  for (const [stationId, extra] of Object.entries(CONFIG.extraNws)) {
    if (stationId === 'note' || !extra.name) continue;
    out.push({
      source: 'NWS',
      stationId,
      name: extra.name,
      tag: extra.tag ?? 'Weather station',
      state: extra.state ?? '',
      elevationFt: extra.elevationFt ?? null,
    });
  }
  return out;
}

/** Mount Washington Observatory mesonet stations that are named, in a stable order. Elevation comes from the live feed. */
export function mesonetStationConfigs(): Array<Pick<ConditionsStation, 'stationId' | 'name' | 'tag'>> {
  return Object.entries(CONFIG.mesonet)
    .filter(([id]) => id !== 'note')
    .map(([stationId, entry]) => ({ stationId, name: entry.name ?? stationId, tag: entry.tag ?? 'Weather station' }));
}

/** New York State Mesonet stations that are named. State is always NY. */
export function nysMesonetStationConfigs(): Array<Pick<ConditionsStation, 'stationId' | 'name' | 'tag'>> {
  return Object.entries(CONFIG.nysMesonet).map(([stationId, entry]) => ({
    stationId,
    name: entry.name ?? stationId,
    tag: entry.tag ?? 'Weather station',
  }));
}

/** The UAlbany Whiteface summit station. */
export function asrcStationConfigs(): Array<Pick<ConditionsStation, 'stationId' | 'name' | 'tag' | 'state' | 'elevationFt'>> {
  return Object.entries(CONFIG.asrc).map(([stationId, entry]) => ({ stationId, ...entry }));
}

/** Public WeatherLink share pages (Saddleback). */
export function weatherLinkStationConfigs(): Array<Pick<ConditionsStation, 'stationId' | 'name' | 'tag' | 'state'> & { shareId: string }> {
  return Object.entries(CONFIG.weatherLink).map(([stationId, entry]) => ({ stationId, ...entry }));
}

/** Mad River Glen's three public Ambient Weather stations. */
export function ambientStationConfigs(): Array<Pick<ConditionsStation, 'stationId' | 'name' | 'tag' | 'state'> & { slug: string }> {
  return Object.entries(CONFIG.ambient).map(([stationId, entry]) => ({ stationId, ...entry }));
}

/** Killington's on-mountain temperatures, as listed on the resort's mountain report. */
export function killingtonStationConfigs(): Array<Pick<ConditionsStation, 'stationId' | 'name' | 'tag' | 'state' | 'elevationFt'> & { resortName: string }> {
  return Object.entries(CONFIG.killington).map(([stationId, entry]) => ({ stationId, ...entry }));
}

/** NWS cooperative observers (volunteers who report once a day), listed whether or not they have reported lately. */
export function observerStationConfigs(): Array<Pick<ConditionsStation, 'stationId' | 'name' | 'tag' | 'state' | 'elevationFt'> & { coopId: string; network: string }> {
  return Object.entries(CONFIG.observers).map(([stationId, entry]) => ({ stationId, ...entry }));
}

/**
 * State road weather stations (VTrans, NHDOT, MaineDOT) as New England Compass publishes them, from
 * config/mountain-weather/road-stations.json (rebuild with scripts/mountain-weather/build-road-stations.ts).
 * `nwsId`: the same sensor through NWS, which fills only gust, humidity and wind direction.
 */
export function roadStationConfigs(): Array<
  Pick<ConditionsStation, 'stationId' | 'name' | 'state' | 'elevationFt'> & { tag: 'Road'; compassId: string; network: string; roadway: string | null; nwsId?: string }
> {
  return Object.entries(ROADS.stations).map(([stationId, e]) => ({
    stationId,
    name: e.name,
    tag: 'Road' as const,
    state: e.state,
    elevationFt: e.elevationFt,
    compassId: e.compassId,
    network: e.network,
    roadway: e.roadway,
    ...(e.nwsId ? { nwsId: e.nwsId } : {}),
  }));
}

/** Resort cameras that show a snow stake: no readings, but a page and a row of their own. */
export function cameraStationConfigs(): Array<Pick<ConditionsStation, 'stationId' | 'name' | 'state' | 'elevationFt'> & { url: string; about: string }> {
  return Object.entries(CONFIG.cameras).map(([stationId, entry]) => ({ stationId, ...entry }));
}

/** "Mount Washington · summit, 6,262 ft": a station described by what it is. */
export function describeStation(station: Pick<ConditionsStation, 'name' | 'tag' | 'elevationFt'>): string {
  const tag = station.tag === 'Weather station' ? 'weather station' : station.tag.toLowerCase();
  const elevation = station.elevationFt != null ? `, ${Math.round(station.elevationFt).toLocaleString('en-US')} ft` : '';
  return `${station.name} · ${tag}${elevation}`;
}

/** For the test: bound stations with neither a name nor an exclusion. */
export function unnamedStations(): string[] {
  return boundStationIds().filter((id) => !isExcludedStation(id) && !CONFIG.names[id]);
}
