import { MOUNTAIN_GAUGES } from '@/lib/fishing/gauges';
import { flagshipBySlug, placeFromCatalog, CURATED_SALTWATER_SLUGS } from '@/lib/fishing/saltwater-place';
import { SHORE_SPOTS } from '@/lib/fishing/shore-spots';
import { buildMountains } from '@/lib/mountains';
import { MOUNTAIN_STATES } from '@/lib/mountain-weather/places';
import { placeHref } from '@/lib/mountain-weather/slugs';
import type { PlaceBrowseRow } from '@/lib/mountain-weather/places-browser';

export type PlaceKind = 'mountain' | 'freshwater' | 'saltwater';

export type UnifiedPlaceRow = PlaceBrowseRow & {
  kind: PlaceKind;
  sectionId: string;
};

const STATE_NAME: Record<string, string> = {
  ny: 'New York',
  nj: 'New Jersey',
  pa: 'Pennsylvania',
  ct: 'Connecticut',
  ri: 'Rhode Island',
  ma: 'Massachusetts',
  vt: 'Vermont',
  nh: 'New Hampshire',
  me: 'Maine',
};

function mountainRows(): UnifiedPlaceRow[] {
  return buildMountains()
    .filter((m) => m.place)
    .map((m) => {
      const href = placeHref(m.place!.id);
      const stateEntry = MOUNTAIN_STATES.find((s) => s.code === m.state);
      return {
        id: m.id,
        kind: 'mountain' as const,
        name: m.name,
        href,
        state: m.state ?? 'other',
        stateName: stateEntry?.name ?? 'Other',
        sectionId: m.place?.sectionId ?? '',
        sectionTitle: m.sectionTitle ?? '',
        elevationFt: m.elevationFt,
        isBase: m.isBase,
        lat: m.lat,
        lng: m.lng,
        tempF: null,
        wind: null,
        lists: m.peaks.map((p) => p.listShort),
        peakHref: m.peaks.length > 0 ? `/peaks/${m.peaks[0].slug}` : null,
        alert: null,
        snow: null,
        hasForecast: true,
      };
    });
}

const REGION_STATE: Record<string, string> = {
  Catskills: 'ny',
  Adirondacks: 'ny',
  Greens: 'vt',
  Whites: 'nh',
  Maine: 'me',
  'Rhode Island': 'ri',
  'New Jersey': 'nj',
  Pennsylvania: 'pa',
  Connecticut: 'ct',
  Massachusetts: 'ma',
};

function freshwaterRows(): UnifiedPlaceRow[] {
  return MOUNTAIN_GAUGES.map((gauge) => {
    const code = REGION_STATE[gauge.region] ?? 'ny';
    return {
      id: `fw-${gauge.site}`,
      kind: 'freshwater' as const,
      name: `USGS ${gauge.site}`,
      href: `/fishing/${gauge.site}`,
      state: code,
      stateName: STATE_NAME[code] ?? code.toUpperCase(),
      sectionId: gauge.region.toLowerCase().replace(/\s+/g, '-'),
      sectionTitle: gauge.region,
      elevationFt: null,
      isBase: false,
      lat: 0,
      lng: 0,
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

function saltwaterSlugRow(slug: string, name: string, state: string, kind: string, href: string, lat: number, lon: number): UnifiedPlaceRow {
  const code = state.toLowerCase();
  return {
    id: `sw-${slug}`,
    kind: 'saltwater',
    name,
    href,
    state: code,
    stateName: STATE_NAME[code] ?? state,
    sectionId: kind,
    sectionTitle: kind,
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
    saltwaterSlugRow(spot.slug, spot.name, 'NY', 'Shore access', `/fishing/saltwater/${spot.slug}`, spot.lat, spot.lon),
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
        'Tide hub',
        `/fishing/saltwater/${slug}`,
        place.lat,
        place.lon,
      ),
    );
  }
  return rows;
}

export function buildUnifiedPlaceDirectory(): UnifiedPlaceRow[] {
  return [...mountainRows(), ...freshwaterRows(), ...saltwaterRows()];
}