import { assembleSaltwaterRows } from '@/lib/fishing/saltwater-rows';
import { fetchSaltwaterGis, type SaltwaterGisFeature } from '@/lib/fishing/saltwater-waters-gis';
import { saltwaterSpotHref } from '@/lib/fishing/saltwater-spot-href';
import { saltwaterSearchHaystack, slimSaltwaterRow, type SaltwaterWireRow } from '@/lib/fishing/saltwater-board-query';
import { mapOpenHref } from '@/lib/maps/map-hub-search';
import type { CatalogSeedEntry, CatalogSeedPlace } from '@/lib/catalog/seed-types';

function haystack(...parts: (string | null | undefined)[]): string {
  return parts
    .filter((part) => part && part.trim())
    .join(' ')
    .toLowerCase();
}

/** Pass `features` to skip the live state GIS servers (CI passes an empty list). */
export async function buildSaltwaterCatalogSeed(
  features?: SaltwaterGisFeature[],
): Promise<{ places: CatalogSeedPlace[]; entries: CatalogSeedEntry[] }> {
  const { rows } = assembleSaltwaterRows('all', features ?? (await fetchSaltwaterGis()).features);
  const places: CatalogSeedPlace[] = [];
  const entries: CatalogSeedEntry[] = [];

  for (const row of rows) {
    const wire = slimSaltwaterRow(row) as SaltwaterWireRow;
    const placeId = `saltwater:${wire.id}`;
    const href = saltwaterSpotHref(wire.id);
    places.push({
      id: placeId,
      name: wire.name,
      lat: wire.lat,
      lng: wire.lon,
      elevationFt: null,
      state: wire.stateLabel?.toLowerCase().slice(0, 2) ?? null,
      region: wire.kind,
      terrain: 'water',
    });
    entries.push({
      id: `saltwater_spot:${wire.id}`,
      placeId,
      slug: wire.id,
      kind: 'saltwater_spot',
      name: wire.name,
      region: `${wire.stateLabel} · ${wire.kind}`,
      state: wire.stateLabel?.toLowerCase().slice(0, 2) ?? null,
      lat: wire.lat,
      lng: wire.lon,
      elevationFt: null,
      tags: [wire.kind],
      href,
      mapHref: mapOpenHref('fishing', wire.lat, wire.lon, `saltwater_spot:${wire.id}`),
      sourceId: wire.id,
      where: 'water',
      meta: { wire, salinityClass: 'saltwater' },
      searchText: haystack(wire.name, wire.stateLabel, wire.kind, wire.county, wire.town, saltwaterSearchHaystack(wire), 'saltwater', 'spot'),
    });
  }

  return { places, entries };
}