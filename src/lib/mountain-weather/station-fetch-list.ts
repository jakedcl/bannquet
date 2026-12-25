import { CatalogUnavailableError } from '@/lib/catalog/load';
import type { StationEntry } from '@/lib/mountain-weather/station-directory';
import type { SnowDepthStationSource } from '@/lib/mountain-weather/snow-depth-stations';
import type { NwsStation, StationTag } from '@/lib/mountain-weather/stations';

/** Config shapes the live Stations load uses to call each feed. */
export type StationFetchList = {
  nws: NwsStation[];
  mesonet: Array<Pick<NwsStation, 'stationId' | 'name' | 'tag'>>;
  nysMesonet: Array<Pick<NwsStation, 'stationId' | 'name' | 'tag'>>;
  asrc: Array<Pick<NwsStation, 'stationId' | 'name' | 'tag' | 'state' | 'elevationFt'>>;
  weatherLink: Array<Pick<NwsStation, 'stationId' | 'name' | 'tag' | 'state'> & { shareId: string }>;
  ambient: Array<Pick<NwsStation, 'stationId' | 'name' | 'tag' | 'state'> & { slug: string }>;
  killington: Array<Pick<NwsStation, 'stationId' | 'name' | 'tag' | 'state' | 'elevationFt'> & { resortName: string }>;
  observers: Array<Pick<NwsStation, 'stationId' | 'name' | 'tag' | 'state' | 'elevationFt'> & { coopId: string; network: string }>;
  roads: Array<
    Pick<NwsStation, 'stationId' | 'name' | 'state' | 'elevationFt'> & {
      tag: 'Road';
      compassId: string;
      network: string;
      roadway: string | null;
      nwsId?: string;
    }
  >;
  snowDepth: Array<{
    stationId: string;
    source: SnowDepthStationSource;
    name: string;
    state: string;
    tag: StationTag;
    elevationFt: number | null;
    manual: boolean;
    siteUrl?: string;
    triplet?: string;
  }>;
};

const SNOW_SOURCES = new Set<SnowDepthStationSource>(['NOHRSC', 'COCORAHS', 'NRCS', 'NWS_HYD']);

function missing(entry: StationEntry, field: string): never {
  throw new CatalogUnavailableError(
    `catalog_station_feeds row "${entry.id}" is missing ${field}. Deploy sync writes feed wiring from the repo configs.`,
  );
}

/** Turn catalog station-feed rows into the same fetch lists the live Stations load used to build from JSON. */
export function stationFetchListFromEntries(entries: readonly StationEntry[]): StationFetchList {
  const list: StationFetchList = {
    nws: [],
    mesonet: [],
    nysMesonet: [],
    asrc: [],
    weatherLink: [],
    ambient: [],
    killington: [],
    observers: [],
    roads: [],
    snowDepth: [],
  };

  for (const entry of entries) {
    switch (entry.source) {
      case 'NWS':
        list.nws.push({
          source: 'NWS',
          stationId: entry.id,
          name: entry.name,
          tag: entry.tag,
          state: entry.state,
          elevationFt: entry.elevationFt,
        });
        break;
      case 'MWO':
        list.mesonet.push({ stationId: entry.id, name: entry.name, tag: entry.tag });
        break;
      case 'NYSM':
        list.nysMesonet.push({ stationId: entry.id, name: entry.name, tag: entry.tag });
        break;
      case 'ASRC':
        list.asrc.push({
          stationId: entry.id,
          name: entry.name,
          tag: entry.tag,
          state: entry.state,
          elevationFt: entry.elevationFt,
        });
        break;
      case 'WEATHERLINK':
        if (!entry.shareId) missing(entry, 'shareId');
        list.weatherLink.push({
          stationId: entry.id,
          name: entry.name,
          tag: entry.tag,
          state: entry.state,
          shareId: entry.shareId,
        });
        break;
      case 'AMBIENT':
        if (!entry.slug) missing(entry, 'slug');
        list.ambient.push({
          stationId: entry.id,
          name: entry.name,
          tag: entry.tag,
          state: entry.state,
          slug: entry.slug,
        });
        break;
      case 'RESORT':
        if (!entry.resortName) missing(entry, 'resortName');
        list.killington.push({
          stationId: entry.id,
          name: entry.name,
          tag: entry.tag,
          state: entry.state,
          elevationFt: entry.elevationFt,
          resortName: entry.resortName,
        });
        break;
      case 'OBSERVER':
        if (!entry.coop?.id || !entry.coop.network) missing(entry, 'coop');
        list.observers.push({
          stationId: entry.id,
          name: entry.name,
          tag: entry.tag,
          state: entry.state,
          elevationFt: entry.elevationFt,
          coopId: entry.coop.id,
          network: entry.coop.network,
        });
        break;
      case 'COMPASS':
        if (!entry.road?.compassId || !entry.road.network) missing(entry, 'road');
        list.roads.push({
          stationId: entry.id,
          name: entry.name,
          tag: 'Road',
          state: entry.state,
          elevationFt: entry.elevationFt,
          compassId: entry.road.compassId,
          network: entry.road.network,
          roadway: entry.road.roadway,
          ...(entry.road.nwsId ? { nwsId: entry.road.nwsId } : {}),
        });
        break;
      case 'NOHRSC':
      case 'COCORAHS':
      case 'NRCS':
      case 'NWS_HYD': {
        if (!SNOW_SOURCES.has(entry.source)) missing(entry, 'snow source');
        if (entry.source === 'NRCS' && !entry.nrcs?.triplet) missing(entry, 'nrcs.triplet');
        list.snowDepth.push({
          stationId: entry.id,
          source: entry.source,
          name: entry.name,
          state: entry.state,
          tag: entry.tag,
          elevationFt: entry.elevationFt,
          // CoCoRaHS rows are volunteer reports. Catalog feed_extra does not store `manual`;
          // every CoCoRaHS snow row is manual and every other snow source is not.
          manual: entry.source === 'COCORAHS',
          ...(entry.nrcs?.siteUrl ? { siteUrl: entry.nrcs.siteUrl } : {}),
          ...(entry.nrcs?.triplet ? { triplet: entry.nrcs.triplet } : {}),
        });
        break;
      }
      default:
        throw new CatalogUnavailableError(
          `catalog_station_feeds row "${entry.id}" has unknown source "${entry.source}".`,
        );
    }
  }

  return list;
}

export function stationFetchIds(list: StationFetchList): string[] {
  return [
    ...list.nws.map((row) => row.stationId),
    ...list.mesonet.map((row) => row.stationId),
    ...list.nysMesonet.map((row) => row.stationId),
    ...list.asrc.map((row) => row.stationId),
    ...list.weatherLink.map((row) => row.stationId),
    ...list.ambient.map((row) => row.stationId),
    ...list.killington.map((row) => row.stationId),
    ...list.observers.map((row) => row.stationId),
    ...list.roads.map((row) => row.stationId),
    ...list.snowDepth.map((row) => row.stationId),
  ].sort();
}
