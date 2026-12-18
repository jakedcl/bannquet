import placesJson from '../../../../config/mountain-weather/places.json';
import adk46 from '../../../../config/challenges/adk46.json';
import cat3500 from '../../../../config/challenges/cat3500.json';
import groupsFile from '../../../../config/challenges/groups.json';
import me4000 from '../../../../config/challenges/me4000.json';
import nh48 from '../../../../config/challenges/nh48.json';
import vt4000 from '../../../../config/challenges/vt4000.json';
import pairsFile from '../../../../config/mountains/list-pairs.json';
import generated from '../../../../config/mountain-weather/station-locations.json';
import hand from '../../../../config/mountain-weather/station-locations-hand.json';
import { CATALOG_BLOB_KEYS } from '@/lib/catalog/blob-keys';
import { buildStationDirectoryFromConfigs } from '@/lib/mountain-weather/station-directory-build';
import { snowDepthStationConfigs } from '@/lib/mountain-weather/snow-depth-stations';

const CHALLENGE_FILES = [cat3500, adk46, nh48, vt4000, me4000];

export type CatalogBlobSeed = { key: string; data: unknown };

export function buildCatalogBlobSeeds(): CatalogBlobSeed[] {
  const stationLocations: Record<
    string,
    { lat: number; lon: number; elevationFt: number | null; basis: string; approximate: boolean }
  > = {};
  for (const [id, raw] of Object.entries({
    ...generated.stations,
    ...hand.stations,
  } as Record<string, { lat: number; lon: number; elevationFt: number | null; basis: string; approximate?: boolean }>)) {
    stationLocations[id] = {
      lat: raw.lat,
      lon: raw.lon,
      elevationFt: raw.elevationFt,
      basis: raw.basis,
      approximate: raw.approximate === true,
    };
  }
  for (const row of snowDepthStationConfigs()) {
    if (stationLocations[row.stationId]) continue;
    stationLocations[row.stationId] = {
      lat: row.lat,
      lon: row.lon,
      elevationFt: row.elevationFt,
      basis:
        row.source === 'NWS_HYD'
          ? (row.note ?? 'Same pin as MMNV1 (stake coordinates unverified)')
          : 'NOHRSC snow-depth table',
      approximate: row.approximate === true,
    };
  }

  const directory = buildStationDirectoryFromConfigs();

  return [
    { key: CATALOG_BLOB_KEYS.mountainWeatherPlaces, data: placesJson },
    { key: CATALOG_BLOB_KEYS.challengeLists, data: CHALLENGE_FILES },
    { key: CATALOG_BLOB_KEYS.challengeGroups, data: groupsFile },
    { key: CATALOG_BLOB_KEYS.stationDirectory, data: directory },
    { key: CATALOG_BLOB_KEYS.stationLocations, data: { stations: stationLocations } },
    { key: CATALOG_BLOB_KEYS.stationLocationNone, data: hand.none ?? {} },
    { key: CATALOG_BLOB_KEYS.peakPlacePairs, data: pairsFile },
  ];
}