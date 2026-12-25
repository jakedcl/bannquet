import { CatalogUnavailableError } from '@/lib/catalog/load';
import type { CoopsLiveProduct, CoopsTideStation } from '@/lib/fishing/coops-tide-catalog';
import { officialTideStationName } from '@/lib/fishing/saltwater-place';

const LIVE_PRODUCTS = new Set<CoopsLiveProduct>(['water_level', 'meteorological', 'water_temperature']);

export type TideStationCatalogRow = {
  sourceId: string | null;
  name: string;
  lat: number | null;
  lng: number | null;
  state: string | null;
  meta: Record<string, unknown> | null;
};

function liveProducts(id: string, meta: Record<string, unknown> | null): CoopsLiveProduct[] {
  const raw = meta?.live;
  if (!Array.isArray(raw)) {
    throw new CatalogUnavailableError(
      `catalog tide_station coops-${id} is missing meta.live. Re-import tide stations on this database.`,
    );
  }
  const live: CoopsLiveProduct[] = [];
  for (const item of raw) {
    if (typeof item !== 'string' || !LIVE_PRODUCTS.has(item as CoopsLiveProduct)) {
      throw new CatalogUnavailableError(
        `catalog tide_station coops-${id} has unknown live product "${String(item)}".`,
      );
    }
    live.push(item as CoopsLiveProduct);
  }
  return live;
}

/** Turn `tide_station:coops-*` catalog rows into the same station list the fixture used. */
export function tideStationsFromCatalogRows(rows: readonly TideStationCatalogRow[]): CoopsTideStation[] {
  if (rows.length === 0) {
    throw new CatalogUnavailableError(
      'catalog tide_station coops rows are empty. Run catalog import once on this database before deploy.',
    );
  }
  return rows.map((row) => {
    const id = row.sourceId?.trim();
    if (!id) {
      throw new CatalogUnavailableError('catalog tide_station coops row is missing source_id.');
    }
    if (row.lat == null || row.lng == null || !Number.isFinite(row.lat) || !Number.isFinite(row.lng)) {
      throw new CatalogUnavailableError(`catalog tide_station coops-${id} is missing coordinates.`);
    }
    const live = liveProducts(id, row.meta);
    return {
      id,
      name: officialTideStationName(id, row.name),
      lat: row.lat,
      lon: row.lng,
      waterTemp: live.includes('water_temperature'),
      state: (row.state ?? '').toUpperCase(),
      live,
    };
  });
}
