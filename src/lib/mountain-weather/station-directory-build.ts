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
import type { StationEntry } from '@/lib/mountain-weather/station-directory';

/** Builds the directory from TS feed configs — used only at catalog import time. */
export function buildStationDirectoryFromConfigs(): StationEntry[] {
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
    entries.push({
      id: s.stationId,
      source: 'WEATHERLINK',
      name: s.name,
      tag: s.tag,
      state: s.state,
      elevationFt: null,
      shareId: s.shareId,
    });
  }
  for (const s of ambientStationConfigs()) {
    entries.push({
      id: s.stationId,
      source: 'AMBIENT',
      name: s.name,
      tag: s.tag,
      state: s.state,
      elevationFt: null,
      slug: s.slug,
    });
  }
  for (const s of killingtonStationConfigs()) {
    entries.push({
      id: s.stationId,
      source: 'RESORT',
      name: s.name,
      tag: s.tag,
      state: s.state,
      elevationFt: s.elevationFt,
      resortName: s.resortName,
    });
  }
  for (const s of observerStationConfigs()) {
    entries.push({
      id: s.stationId,
      source: 'OBSERVER',
      name: s.name,
      tag: s.tag,
      state: s.state,
      elevationFt: s.elevationFt,
      coop: { id: s.coopId, network: s.network },
    });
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