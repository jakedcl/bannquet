import snowDepthJson from '../../../config/mountain-weather/snow-depth-stations.json';
import { isCoopNohrscMergedNohrscStationId } from '@/lib/mountain-weather/coop-nohrsc-merge';
import type { StationTag } from '@/lib/mountain-weather/stations';

export type SnowDepthStationSource = 'NOHRSC' | 'COCORAHS' | 'NRCS' | 'NWS_HYD';

export type SnowDepthStationConfig = {
  source: SnowDepthStationSource;
  name: string;
  state: string;
  tag: StationTag;
  elevationFt: number | null;
  lat: number;
  lon: number;
  /** CoCoRaHS and similar once-a-day reports. */
  manual: boolean;
  approximate?: boolean;
  note?: string;
  sitenum?: number;
  siteUrl?: string;
  triplet?: string;
};

type File = {
  version: number;
  skipDupes: string[];
  ruleSummary: string;
  stations: Record<string, SnowDepthStationConfig>;
};

const FILE = snowDepthJson as File;

export function snowDepthStationRuleSummary(): string {
  return FILE.ruleSummary;
}

export function snowDepthStationConfigs(): Array<SnowDepthStationConfig & { stationId: string }> {
  return Object.entries(FILE.stations)
    .filter(([stationId]) => !isCoopNohrscMergedNohrscStationId(stationId))
    .map(([stationId, config]) => ({ stationId, ...config }));
}

export function snowDepthStationIds(): string[] {
  return Object.keys(FILE.stations).sort();
}

export function findSnowDepthStationConfig(stationId: string): (SnowDepthStationConfig & { stationId: string }) | null {
  const config = FILE.stations[stationId];
  if (!config) return null;
  return { stationId, ...config };
}

/** Stations in the snow table that already have a full weather station page (no second directory row). */
export function snowDepthDirectorySkipIds(): Set<string> {
  return new Set(FILE.skipDupes);
}