import { MOUNTAIN_GAUGES } from '@/lib/fishing/gauges';
import {
  compareFreshwaterDirectory,
  freshwaterPlaceDisplayName,
  riverGaugeGeo,
} from '@/lib/fishing/freshwater-place';
import { flagshipBySlug, placeFromCatalog, CURATED_SALTWATER_SLUGS, saltwaterConditionsHref } from '@/lib/fishing/saltwater-place';
import { saltwaterSpotHref } from '@/lib/fishing/saltwater-spot-href';
import { SHORE_SPOTS } from '@/lib/fishing/shore-spots';
import { buildMountains, challengePeakHref, type Mountain } from '@/lib/mountains';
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
                const peakPage = challengePeakHref(m.peaks[0].slug);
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
  return [...MOUNTAIN_GAUGES].sort(compareFreshwaterDirectory).map((gauge) => {
    const code = stateCodeForFishingRegion(gauge.region);
    const region = freshwaterPlaceRegion(gauge.region);
    const geo = riverGaugeGeo(gauge.site);
    return {
      id: `fw-${gauge.site}`,
      kind: 'freshwater' as const,
      name: freshwaterPlaceDisplayName(gauge.site),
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

/** Rows for the home place selector: mountains, then ranked freshwater, then saltwater. */
export function buildHomePlaceSelectorRows(): UnifiedPlaceRow[] {
  return buildUnifiedPlaceDirectoryFromFiles();
}