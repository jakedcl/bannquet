import { cache } from 'react';
import { isDatabaseConfigured } from '@/db';
import { loadPoiBrowseRows } from '@/lib/catalog/load-poi';
import { MOUNTAIN_GAUGES } from '@/lib/fishing/gauges';
import {
  compareFreshwaterDirectory,
  freshwaterPlaceName,
  isFreshwaterPlaceSite,
  riverGaugeGeo,
} from '@/lib/fishing/freshwater-place';
import { flagshipBySlug, placeFromCatalog, CURATED_SALTWATER_SLUGS, saltwaterConditionsHref } from '@/lib/fishing/saltwater-place';
import { saltwaterSpotHref } from '@/lib/fishing/saltwater-spot-href';
import { SHORE_SPOTS } from '@/lib/fishing/shore-spots';
import { buildMountains, type Mountain } from '@/lib/mountains';
import { buildMountainsFromFiles } from '@/lib/catalog/import/mountains-from-files';
import { placeHref } from '@/lib/mountain-weather/slugs';
import type { PlaceBrowseRow } from '@/lib/mountain-weather/places-browser';
import {
  freshwaterPlaceRegion,
  normalizeMountainPlaceRegion,
  placeStateName,
  saltwaterCoastRegion,
  stateCodeForFishingRegion,
} from '@/lib/places-regions';

export type PlaceKind = 'mountain' | 'freshwater' | 'saltwater';

export type UnifiedPlaceRow = PlaceBrowseRow & {
  kind: PlaceKind;
  sectionId: string;
};

function mountainRowsFrom(mountains: Mountain[]): UnifiedPlaceRow[] {
  return mountains
    .filter((m) => m.place)
    .map((m) => {
      const href = placeHref(m.place!.id);
      const state = (m.state ?? 'ny').toLowerCase();
      const region = normalizeMountainPlaceRegion(m.place?.sectionId ?? '', m.sectionTitle ?? '');
      return {
        id: m.id,
        kind: 'mountain' as const,
        name: m.name,
        href,
        state,
        stateName: placeStateName(state),
        sectionId: region.sectionId,
        sectionTitle: region.sectionTitle,
        elevationFt: m.elevationFt,
        isBase: m.isBase,
        lat: m.lat,
        lng: m.lng,
        tempF: null,
        wind: null,
        lists: m.peaks.map((p) => p.listShort),
        peakHref:
          m.peaks.length > 0 && m.peaks[0]
            ? (() => {
                const peakPage = placeHref(m.place?.id ?? m.peaks[0].slug);
                return peakPage !== href ? peakPage : null;
              })()
            : null,
        alert: null,
        snow: null,
        hasForecast: true,
      };
    });
}

function freshwaterRows(): UnifiedPlaceRow[] {
  const places = MOUNTAIN_GAUGES.filter((gauge) => isFreshwaterPlaceSite(gauge.site));
  return places.sort(compareFreshwaterDirectory).map((gauge) => {
    const code = stateCodeForFishingRegion(gauge.region);
    const region = freshwaterPlaceRegion(gauge.region);
    const geo = riverGaugeGeo(gauge.site);
    return {
      id: `fw-${gauge.site}`,
      kind: 'freshwater' as const,
      name: freshwaterPlaceName(gauge.site),
      href: `/fishing/${gauge.site}`,
      state: code,
      stateName: placeStateName(code),
      sectionId: region.sectionId,
      sectionTitle: region.sectionTitle,
      elevationFt: null,
      isBase: false,
      lat: geo?.lat ?? 0,
      lng: geo?.lon ?? 0,
      tempF: null,
      wind: null,
      lists: [],
      peakHref: null,
      alert: null,
      snow: null,
      hasForecast: false,
    };
  });
}

function saltwaterSlugRow(
  slug: string,
  name: string,
  stateCode: string,
  href: string,
  lat: number,
  lon: number,
): UnifiedPlaceRow {
  const code = stateCode.toLowerCase();
  const region = saltwaterCoastRegion(slug);
  return {
    id: `sw-${slug}`,
    kind: 'saltwater',
    name,
    href,
    state: code,
    stateName: placeStateName(code),
    sectionId: region.sectionId,
    sectionTitle: region.sectionTitle,
    elevationFt: null,
    isBase: false,
    lat,
    lng: lon,
    tempF: null,
    wind: null,
    lists: [],
    peakHref: null,
    alert: null,
    snow: null,
    hasForecast: false,
  };
}

function saltwaterRows(): UnifiedPlaceRow[] {
  const rows: UnifiedPlaceRow[] = SHORE_SPOTS.map((spot) =>
    saltwaterSlugRow(spot.slug, spot.name, 'ny', saltwaterSpotHref(`shore-${spot.slug}`), spot.lat, spot.lon),
  );
  for (const slug of CURATED_SALTWATER_SLUGS) {
    if (SHORE_SPOTS.some((s) => s.slug === slug)) continue;
    const legacy = flagshipBySlug(slug);
    if (!legacy) continue;
    const place = placeFromCatalog(legacy.id);
    if (!place) continue;
    rows.push(
      saltwaterSlugRow(
        slug,
        place.label,
        place.state,
        saltwaterConditionsHref(place),
        place.lat,
        place.lon,
      ),
    );
  }
  return rows;
}

export async function buildUnifiedPlaceDirectory(): Promise<UnifiedPlaceRow[]> {
  return [...mountainRowsFrom(await buildMountains()), ...freshwaterRows(), ...saltwaterRows()];
}

/** Catalog import / seed only — reads config files, not Postgres blobs. */
export function buildUnifiedPlaceDirectoryFromFiles(): UnifiedPlaceRow[] {
  return [...mountainRowsFrom(buildMountainsFromFiles()), ...freshwaterRows(), ...saltwaterRows()];
}

const SELECTOR_KIND_ORDER: PlaceKind[] = ['mountain', 'freshwater', 'saltwater'];

/** Rows for the home place selector: mountains, then ranked freshwater, then saltwater. */
export function buildHomePlaceSelectorRows(): UnifiedPlaceRow[] {
  return buildUnifiedPlaceDirectoryFromFiles();
}

/**
 * Keep the picker in the same order as the file-built list. Catalog POI rows
 * carry the labels and links; git order is only the template. Extra catalog
 * rows that are not in the file list follow, grouped by kind then name.
 */
export function orderHomePlaceSelectorRows(
  rows: UnifiedPlaceRow[],
  template: UnifiedPlaceRow[] = buildHomePlaceSelectorRows(),
): UnifiedPlaceRow[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const used = new Set<string>();
  const ordered: UnifiedPlaceRow[] = [];
  for (const item of template) {
    const row = byId.get(item.id);
    if (!row) continue;
    ordered.push(row);
    used.add(row.id);
  }
  const extras = rows
    .filter((row) => !used.has(row.id))
    .sort((a, b) => {
      const kind = SELECTOR_KIND_ORDER.indexOf(a.kind) - SELECTOR_KIND_ORDER.indexOf(b.kind);
      if (kind !== 0) return kind;
      return a.name.localeCompare(b.name);
    });
  return [...ordered, ...extras];
}

/** Catalog rows when present; otherwise the file-built picker list. */
export function homePlaceSelectorRowsFromCatalog(
  poi: UnifiedPlaceRow[] | null | undefined,
): UnifiedPlaceRow[] {
  if (!poi || poi.length === 0) return buildHomePlaceSelectorRows();
  return orderHomePlaceSelectorRows(poi);
}

async function readHomePlaceSelectorRows(): Promise<UnifiedPlaceRow[]> {
  if (!isDatabaseConfigured()) return buildHomePlaceSelectorRows();
  try {
    return homePlaceSelectorRowsFromCatalog(await loadPoiBrowseRows());
  } catch {
    return buildHomePlaceSelectorRows();
  }
}

/**
 * Home and `/places/[slug]` picker rows from `catalog_poi` (same cached read as
 * `/?tab=places`). Falls back to the file-built list when the database is
 * missing, empty, or unreachable so the place page still opens.
 */
export const loadHomePlaceSelectorRows = cache(readHomePlaceSelectorRows);