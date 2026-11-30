import {
  asrcStationConfigs,
  conditionsStations,
  mesonetStationConfigs,
  nysMesonetStationConfigs,
  weatherLinkStationConfigs,
  type ConditionsSource,
  type StationTag,
} from '@/lib/mountain-weather/conditions-stations';

/** Every station that has a page: one entry, one unique id. */
export type StationEntry = {
  id: string;
  source: ConditionsSource;
  name: string;
  tag: StationTag;
  state: string;
  elevationFt: number | null;
  /** WeatherLink only: the public share page's id. */
  shareId?: string;
};

export function stationDirectory(): StationEntry[] {
  const entries: StationEntry[] = [];
  for (const s of conditionsStations()) {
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
  return entries;
}

export function findStation(id: string): StationEntry | null {
  const wanted = id.toUpperCase();
  return stationDirectory().find((entry) => entry.id.toUpperCase() === wanted) ?? null;
}
