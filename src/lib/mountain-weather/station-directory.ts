import {
  ambientStationConfigs,
  asrcStationConfigs,
  killingtonStationConfigs,
  observerStationConfigs,
  roadStationConfigs,
  nwsStations,
  mesonetStationConfigs,
  nysMesonetStationConfigs,
  weatherLinkStationConfigs,
  type StationSource,
  type StationTag,
} from '@/lib/mountain-weather/stations';
import { snowDepthStationConfigs } from '@/lib/mountain-weather/snow-depth-stations';

/** Every station that has a page: one entry, one unique id. */
export type StationEntry = {
  id: string;
  source: StationSource;
  name: string;
  tag: StationTag;
  state: string;
  elevationFt: number | null;
  /** WeatherLink only: the public share page's id. */
  shareId?: string;
  /** Ambient Weather only: the public device id. */
  slug?: string;
  /** Killington only: the sensor's name on the resort's page. */
  resortName?: string;
  /** Cooperative observers only: the observer's id and its IEM network, e.g. VT_COOP. */
  coop?: { id: string; network: string };
  /** Road stations only: the Compass record, and the NWS id of the same sensor when NWS fills gaps. */
  road?: { compassId: string; network: string; roadway: string | null; nwsId?: string };
  /** Snow-depth / SCAN / HYD stations: not listed in the collapsed Live "other stations" links. */
  snowDepthOnly?: boolean;
  nrcs?: { sitenum: number; triplet: string; siteUrl: string };
};

export function stationDirectory(): StationEntry[] {
  const entries: StationEntry[] = [];
  for (const s of nwsStations()) {
    entries.push({ id: s.stationId, source: s.source, name: s.name, tag: s.tag, state: s.state, elevationFt: s.elevationFt });
  }
  for (const s of mesonetStationConfigs()) {
    entries.push({ id: s.stationId, source: 'MWO', name: s.name, tag: s.tag, state: 'NH', elevationFt: null });
  }
  for (const s of nysMesonetStationConfigs()) {
    entries.push({ id: s.stationId, source: 'NYSM', name: s.name, tag: s.tag, state: 'NY', elevationFt: null });
  }
  for (const s of asrcStationConfigs()) {
    entries.push({ id: s.stationId, source: 'ASRC', name: s.name, tag: s.tag, state: s.state, elevationFt: s.elevationFt });
  }
  for (const s of weatherLinkStationConfigs()) {
    entries.push({ id: s.stationId, source: 'WEATHERLINK', name: s.name, tag: s.tag, state: s.state, elevationFt: null, shareId: s.shareId });
  }
  for (const s of ambientStationConfigs()) {
    entries.push({ id: s.stationId, source: 'AMBIENT', name: s.name, tag: s.tag, state: s.state, elevationFt: null, slug: s.slug });
  }
  for (const s of killingtonStationConfigs()) {
    entries.push({ id: s.stationId, source: 'RESORT', name: s.name, tag: s.tag, state: s.state, elevationFt: s.elevationFt, resortName: s.resortName });
  }
  for (const s of observerStationConfigs()) {
    entries.push({ id: s.stationId, source: 'OBSERVER', name: s.name, tag: s.tag, state: s.state, elevationFt: s.elevationFt, coop: { id: s.coopId, network: s.network } });
  }
  for (const s of roadStationConfigs()) {
    entries.push({
      id: s.stationId,
      source: 'COMPASS',
      name: s.name,
      tag: 'Road',
      state: s.state,
      elevationFt: s.elevationFt,
      road: { compassId: s.compassId, network: s.network, roadway: s.roadway, ...(s.nwsId ? { nwsId: s.nwsId } : {}) },
    });
  }
  for (const s of snowDepthStationConfigs()) {
    entries.push({
      id: s.stationId,
      source: s.source as StationSource,
      name: s.name,
      tag: s.tag,
      state: s.state,
      elevationFt: s.elevationFt,
      snowDepthOnly: true,
      ...(s.sitenum && s.triplet && s.siteUrl
        ? { nrcs: { sitenum: s.sitenum, triplet: s.triplet, siteUrl: s.siteUrl } }
        : {}),
    });
  }
  return entries;
}

/** The page id for a station name, for linking a name in a list (names are unique; a test checks). */
export function stationIdForName(name: string): string | null {
  return stationDirectory().find((entry) => entry.name === name)?.id ?? null;
}

export function findStation(id: string): StationEntry | null {
  const wanted = id.toUpperCase();
  return stationDirectory().find((entry) => entry.id.toUpperCase() === wanted) ?? null;
}
