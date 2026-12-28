import pairsFile from '../../../config/mountains/list-pairs.json';
import { CATALOG_BLOB_KEYS } from '@/lib/catalog/blob-keys';
import { buildCatalogSeed } from '@/lib/catalog/build-seed';
import { gitRepoFingerprint } from '@/lib/catalog/git-repo-fingerprint';
import { buildCatalogBlobSeeds } from '@/lib/catalog/import/file-blobs';
import { buildMountainsFromFiles } from '@/lib/catalog/import/mountains-from-files';
import { CURATED_FRESHWATER_PLACES, isFreshwaterPlaceSite } from '@/lib/fishing/freshwater-place';
import { RETIRED_PLACE_IDS } from '@/lib/mountain-weather/slugs';
import type {
  CatalogSeedEntry,
  CatalogSeedMountainPeak,
  CatalogSeedPlace,
  CatalogSeedPoi,
} from '@/lib/catalog/seed-types';

export const GIT_SYNC_BLOB_KEYS = [
  CATALOG_BLOB_KEYS.mountainWeatherPlaces,
  CATALOG_BLOB_KEYS.challengeLists,
  CATALOG_BLOB_KEYS.challengeGroups,
] as const;

export type GitSyncBlobKey = (typeof GIT_SYNC_BLOB_KEYS)[number];

export type GitSyncBlob = {
  key: GitSyncBlobKey;
  data: unknown;
  fingerprint: string;
};

export type GitSyncPlace = CatalogSeedPlace & { fingerprint: string };
export type GitSyncEntry = CatalogSeedEntry & { fingerprint: string };
export type GitSyncEntryWithPlace = GitSyncEntry & { place: CatalogSeedPlace | null };
export type GitSyncPoi = CatalogSeedPoi & { fingerprint: string; place: CatalogSeedPlace };
export type GitSyncMountainPeak = CatalogSeedMountainPeak & { fingerprint: string };

export type GitCatalogSyncSeed = {
  blobs: GitSyncBlob[];
  mountainPlaces: GitSyncPlace[];
  mountainEntries: GitSyncEntry[];
  peakEntries: GitSyncEntry[];
  /** River place search rows: written when git changes, like the POI rows. */
  riverEntries: GitSyncEntryWithPlace[];
  /** Station and gauge search rows: added when missing, never rewritten here. */
  stationEntries: GitSyncEntryWithPlace[];
  mountainPeaks: GitSyncMountainPeak[];
  poi: GitSyncPoi[];
};

export function placeFingerprintPayload(place: CatalogSeedPlace) {
  return {
    id: place.id,
    name: place.name,
    lat: place.lat,
    lng: place.lng,
    elevationFt: place.elevationFt,
    state: place.state,
    region: place.region,
    terrain: place.terrain,
  };
}

export function entryFingerprintPayload(entry: CatalogSeedEntry, place: CatalogSeedPlace | null) {
  return {
    id: entry.id,
    placeId: entry.placeId,
    kind: entry.kind,
    slug: entry.slug,
    name: entry.name,
    href: entry.href,
    mapHref: entry.mapHref,
    sourceId: entry.sourceId,
    tags: entry.tags,
    meta: entry.meta,
    searchText: entry.searchText,
    place: place ? placeFingerprintPayload(place) : null,
  };
}

export function poiFingerprintPayload(poi: CatalogSeedPoi, place: CatalogSeedPlace) {
  return {
    placeId: poi.placeId,
    kind: poi.kind,
    sectionId: poi.sectionId,
    sectionTitle: poi.sectionTitle,
    href: poi.href,
    state: poi.state,
    stateName: poi.stateName,
    lists: poi.lists,
    peakHref: poi.peakHref,
    hasForecast: poi.hasForecast,
    isBase: poi.isBase,
    displayName: poi.displayName,
    place: placeFingerprintPayload(place),
  };
}

export function mountainPeakFingerprintPayload(row: CatalogSeedMountainPeak) {
  return {
    mountainPlaceId: row.mountainPlaceId,
    peakSlug: row.peakSlug,
    listId: row.listId,
    listShort: row.listShort,
    listName: row.listName,
  };
}

/** Git snapshots deploy copies into Postgres: places/challenge blobs, mountain/peak rows, POI. */
export function buildGitCatalogSyncSeed(): GitCatalogSyncSeed {
  const blobByKey = new Map(buildCatalogBlobSeeds().map((blob) => [blob.key, blob.data]));
  const blobs: GitSyncBlob[] = GIT_SYNC_BLOB_KEYS.map((key) => {
    const data = blobByKey.get(key);
    if (data === undefined) throw new Error(`Missing git catalog blob seed for ${key}`);
    return { key, data, fingerprint: gitRepoFingerprint(data) };
  });

  const bundle = buildCatalogSeed();
  const placeById = new Map(bundle.places.map((place) => [place.id, place]));
  const mountainIds = new Set(buildMountainsFromFiles().map((mountain) => mountain.id));

  const mountainPlaces: GitSyncPlace[] = bundle.places
    .filter((place) => mountainIds.has(place.id))
    .map((place) => ({ ...place, fingerprint: gitRepoFingerprint(placeFingerprintPayload(place)) }));

  const mountainEntries: GitSyncEntry[] = bundle.entries
    .filter((entry) => entry.kind === 'mountain')
    .map((entry) => ({
      ...entry,
      fingerprint: gitRepoFingerprint(entryFingerprintPayload(entry, entry.placeId ? placeById.get(entry.placeId) ?? null : null)),
    }));

  const peakEntries: GitSyncEntry[] = bundle.entries
    .filter((entry) => entry.kind === 'peak')
    .map((entry) => ({
      ...entry,
      fingerprint: gitRepoFingerprint(entryFingerprintPayload(entry, entry.placeId ? placeById.get(entry.placeId) ?? null : null)),
    }));

  const withFingerprint = (entry: CatalogSeedEntry): GitSyncEntryWithPlace => ({
    ...entry,
    place: entry.placeId ? placeById.get(entry.placeId) ?? null : null,
    fingerprint: gitRepoFingerprint(entryFingerprintPayload(entry, null)),
  });
  const riverEntries = bundle.entries.filter((entry) => entry.id.startsWith('place:fw-')).map(withFingerprint);
  const stationEntries = bundle.entries
    .filter(
      (entry) =>
        entry.kind === 'weather_station' || entry.kind === 'river_gauge' || entry.id.startsWith('freshwater_spot:'),
    )
    .map(withFingerprint);

  const mountainPeaks: GitSyncMountainPeak[] = bundle.mountainPeaks.map((row) => ({
    ...row,
    fingerprint: gitRepoFingerprint(mountainPeakFingerprintPayload(row)),
  }));

  const poi: GitSyncPoi[] = bundle.poi.map((row) => {
    const place = placeById.get(row.placeId);
    if (!place) throw new Error(`POI ${row.placeId} has no catalog place in the git seed`);
    return {
      ...row,
      place,
      fingerprint: gitRepoFingerprint(poiFingerprintPayload(row, place)),
    };
  });

  return { blobs, mountainPlaces, mountainEntries, peakEntries, riverEntries, stationEntries, mountainPeaks, poi };
}

/**
 * Rows a retired place, or a river gauge that no longer stands for a place, leaves behind. Sync removes only
 * these ids, so rows that exist only in Postgres stay. `catalog_places` rows stay too: deleting one cascades.
 */
export function retiredCatalogRows(): { poiIds: string[]; entryIds: string[]; mountainIds: string[] } {
  const mountainIds = Object.keys(RETIRED_PLACE_IDS);
  const riverIds = CURATED_FRESHWATER_PLACES.filter((row) => !isFreshwaterPlaceSite(row.site)).map(
    (row) => `fw-${row.site}`,
  );
  // A peak that gained a place page used to have its own mountain row.
  const pairedPeaks = pairsFile.pairs.map((pair) => pair.peak);
  return {
    poiIds: [...mountainIds, ...riverIds],
    entryIds: [
      ...mountainIds.map((id) => `mountain:${id}`),
      ...riverIds.map((id) => `place:${id}`),
      ...pairedPeaks.map((slug) => `mountain:${slug}`),
    ],
    mountainIds: [...mountainIds, ...pairedPeaks],
  };
}
