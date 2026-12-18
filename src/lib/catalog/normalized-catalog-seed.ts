import pairsFile from '../../../config/mountains/list-pairs.json';
import hand from '../../../config/mountain-weather/station-locations-hand.json';
import { buildStationDirectoryFromConfigs } from '@/lib/mountain-weather/station-directory-build';
import { buildStationLocationMap } from '@/lib/mountain-weather/station-locations-build';
import { stationEntryToFeedRow } from '@/lib/catalog/station-feed-rows';

export function buildPeakPairRows() {
  return pairsFile.pairs.map((pair) => ({
    peakSlug: pair.peak,
    placeId: pair.place,
  }));
}

export function buildStationFeedRows(updatedAt = new Date()) {
  return buildStationDirectoryFromConfigs().map((entry) => stationEntryToFeedRow(entry, updatedAt));
}

export function buildStationLocationRows() {
  const locationMap = buildStationLocationMap();
  const none = (hand.none ?? {}) as Record<string, string>;
  const locIds = new Set<string>([...locationMap.keys(), ...Object.keys(none)]);
  const rows = [];
  for (const id of locIds) {
    const loc = locationMap.get(id);
    const reason = none[id] ?? null;
    rows.push({
      id,
      lat: loc?.lat ?? null,
      lng: loc?.lon ?? null,
      elevationFt: loc?.elevationFt ?? null,
      basis: loc?.basis ?? null,
      approximate: loc?.approximate ?? null,
      noLocationReason: reason,
    });
  }
  return rows;
}