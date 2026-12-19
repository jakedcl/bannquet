import placesJson from '../../../../config/mountain-weather/places.json';
import adk46 from '../../../../config/challenges/adk46.json';
import cat3500 from '../../../../config/challenges/cat3500.json';
import groupsFile from '../../../../config/challenges/groups.json';
import me4000 from '../../../../config/challenges/me4000.json';
import nh48 from '../../../../config/challenges/nh48.json';
import vt4000 from '../../../../config/challenges/vt4000.json';
import pairsFile from '../../../../config/mountains/list-pairs.json';
import hand from '../../../../config/mountain-weather/station-locations-hand.json';
import { CATALOG_BLOB_KEYS } from '@/lib/catalog/blob-keys';
import { buildStationDirectoryFromConfigs } from '@/lib/mountain-weather/station-directory-build';
import { buildStationLocationMap } from '@/lib/mountain-weather/station-locations-build';

const CHALLENGE_FILES = [cat3500, adk46, nh48, vt4000, me4000];

export type CatalogBlobSeed = { key: string; data: unknown };

export function buildCatalogBlobSeeds(): CatalogBlobSeed[] {
  const stationLocations = Object.fromEntries(buildStationLocationMap());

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