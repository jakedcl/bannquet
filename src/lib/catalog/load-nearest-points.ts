import { and, eq, isNull, isNotNull, notInArray, or } from 'drizzle-orm';
import { getDb } from '@/db';
import { catalogEntries, catalogPlaces } from '@/db/schema';
import { assertUnderNextDataCacheLimit } from '@/lib/catalog/cache-limit';
import { catalogNearestEntrySelect } from '@/lib/catalog/entry-select';
import { wrapCatalogRequestCache } from '@/lib/catalog/wrap-request-cache';
import type { CatalogKind } from '@/lib/catalog/types';
import { FRESHWATER_BOARD_STATE_CODES } from '@/lib/catalog/load-chunks';
import type { NearestStationKind } from '@/lib/catalog/nearest-station';
import {
  nearestCatalogStationFromItems,
  type NearestStationMatch,
} from '@/lib/catalog/nearest-station';

export type NearestCatalogPointItem = {
  kind: CatalogKind;
  name: string;
  href: string;
  lat: number | null;
  lng: number | null;
  meta: Record<string, unknown>;
  searchText: '';
};

function rowToNearestItem(row: {
  kind: string;
  name: string;
  href: string;
  meta: Record<string, unknown>;
  lat: number | null;
  lng: number | null;
}): NearestCatalogPointItem {
  return {
    kind: row.kind as CatalogKind,
    name: row.name,
    href: row.href,
    meta: row.meta,
    lat: row.lat,
    lng: row.lng,
    searchText: '',
  };
}

async function readRiverGaugePointsChunk(
  state: (typeof FRESHWATER_BOARD_STATE_CODES)[number] | 'gauges' | 'other',
): Promise<NearestCatalogPointItem[]> {
  const db = getDb();
  let where;
  if (state === 'gauges') {
    where = and(eq(catalogEntries.kind, 'river_gauge'), isNotNull(catalogPlaces.lat), isNotNull(catalogPlaces.lng));
  } else if (state === 'other') {
    where = and(
      eq(catalogEntries.kind, 'freshwater_spot'),
      isNotNull(catalogPlaces.lat),
      isNotNull(catalogPlaces.lng),
      or(isNull(catalogPlaces.state), notInArray(catalogPlaces.state, [...FRESHWATER_BOARD_STATE_CODES])),
    );
  } else {
    where = and(
      eq(catalogEntries.kind, 'freshwater_spot'),
      eq(catalogPlaces.state, state),
      isNotNull(catalogPlaces.lat),
      isNotNull(catalogPlaces.lng),
    );
  }

  const rows = await db
    .select(catalogNearestEntrySelect)
    .from(catalogEntries)
    .innerJoin(catalogPlaces, eq(catalogEntries.placeId, catalogPlaces.id))
    .where(where);

  const items = rows.map((row) => rowToNearestItem(row));
  assertUnderNextDataCacheLimit(items, `catalog-nearest-river-${state}`);
  return items;
}

async function readTideStationPoints(): Promise<NearestCatalogPointItem[]> {
  const rows = await getDb()
    .select(catalogNearestEntrySelect)
    .from(catalogEntries)
    .innerJoin(catalogPlaces, eq(catalogEntries.placeId, catalogPlaces.id))
    .where(
      and(
        eq(catalogEntries.kind, 'tide_station'),
        isNotNull(catalogPlaces.lat),
        isNotNull(catalogPlaces.lng),
      ),
    );
  const items = rows.map((row) => rowToNearestItem(row));
  assertUnderNextDataCacheLimit(items, 'catalog-nearest-tide');
  return items;
}

const RIVER_CHUNK_LOADERS: (() => Promise<NearestCatalogPointItem[]>)[] = [
  wrapCatalogRequestCache('catalog-nearest-river-gauges-v1', () => readRiverGaugePointsChunk('gauges'), {
    revalidate: 3600,
    tags: ['catalog'],
  }),
  ...FRESHWATER_BOARD_STATE_CODES.map((state) =>
    wrapCatalogRequestCache(`catalog-nearest-river-fw-${state}-v1`, () => readRiverGaugePointsChunk(state), {
      revalidate: 3600,
      tags: ['catalog'],
    }),
  ),
  wrapCatalogRequestCache('catalog-nearest-river-fw-other-v1', () => readRiverGaugePointsChunk('other'), {
    revalidate: 3600,
    tags: ['catalog'],
  }),
];

const loadTidePointsCached = wrapCatalogRequestCache('catalog-nearest-tide-v1', readTideStationPoints, {
  revalidate: 3600,
  tags: ['catalog'],
});

async function riverGaugeNearestItems(): Promise<NearestCatalogPointItem[]> {
  const parts = await Promise.all(RIVER_CHUNK_LOADERS.map((load) => load()));
  return parts.flat();
}

export async function nearestCatalogStationFromDb(
  kind: NearestStationKind,
  lat: number,
  lng: number,
): Promise<NearestStationMatch | null> {
  if (kind === 'weather') {
    throw new Error('weather nearest uses station directory, not catalog scans');
  }
  const items =
    kind === 'tide' ? await loadTidePointsCached() : await riverGaugeNearestItems();
  return nearestCatalogStationFromItems(items, kind, lat, lng);
}