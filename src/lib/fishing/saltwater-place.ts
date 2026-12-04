import { COOPS_NE_TIDE_CATALOG, type CoopsLiveProduct } from '@/lib/fishing/coops-tide-catalog';

export type SaltwaterPlace = {
  id: string;
  slug: string | null;
  label: string;
  officialName: string;
  lat: number;
  lon: number;
  state: string;
  waterTemp: boolean;
  /** Live instruments NOAA lists here. Empty means prediction-only. */
  live: readonly CoopsLiveProduct[];
};

/** @deprecated Use SaltwaterPlace — kept for existing imports. */
export type TideStation = SaltwaterPlace;

export type SensorStation = {
  id: string;
  name: string;
  lat: number;
  lon: number;
};

const LEGACY_BY_ID = new Map(
  [
    {
      id: '8519436',
      slug: 'great-kills',
      label: 'Great Kills',
      officialName: 'Great Kills Harbor',
      lat: 40.5433,
      lon: -74.14,
    },
    {
      id: '8519112',
      slug: 'st-george',
      label: 'St. George',
      officialName: 'St. George, Staten Island',
      lat: 40.6433,
      lon: -74.0733,
    },
    {
      id: '8519483',
      slug: 'bergen-point',
      label: 'Bergen Point',
      officialName: 'Bergen Point West Reach',
      lat: 40.63911,
      lon: -74.14631,
    },
    {
      id: '8519726',
      slug: 'princes-bay',
      label: 'Princes Bay',
      officialName: 'Princes Bay',
      lat: 40.5117,
      lon: -74.2,
    },
    {
      id: '8531680',
      slug: 'sandy-hook',
      label: 'Sandy Hook',
      officialName: 'Sandy Hook, Fort Hancock',
      lat: 40.4669,
      lon: -74.0094,
    },
  ].map((row) => [row.id, row]),
);

const LEGACY_BY_SLUG = new Map([...LEGACY_BY_ID.values()].map((row) => [row.slug, row]));

/** Short list at the top of the station picker. */
export const POPULAR_STATION_IDS = [
  '8519436',
  '8531680',
  '8418150',
  '8443970',
  '8452660',
  '8461490',
  '8534720',
  '8413320',
] as const;

export const DEFAULT_PLACE_ID = '8519436';

/** Past this many miles a spot shows a dash instead of a borrowed tide station or sensor. */
export const SALTWATER_NEAR_MI = 15;

/**
 * Subordinate stations: NOAA only publishes high/low (interval=hilo), not 30-minute curves.
 */
export const HILO_ONLY_STATIONS = new Set(['8519112', '8519726']);

const CATALOG_BY_ID = new Map(COOPS_NE_TIDE_CATALOG.map((station) => [station.id, station]));

export function titleCaseName(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return raw;
  if (trimmed === trimmed.toUpperCase()) {
    return trimmed
      .toLowerCase()
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }
  return trimmed;
}

function fallbackPlace(): SaltwaterPlace {
  const legacy = LEGACY_BY_ID.get(DEFAULT_PLACE_ID)!;
  return {
    id: legacy.id,
    slug: legacy.slug,
    label: legacy.label,
    officialName: legacy.officialName,
    lat: legacy.lat,
    lon: legacy.lon,
    state: 'NY',
    waterTemp: false,
    live: [],
  };
}

export function placeFromCatalog(id: string): SaltwaterPlace | null {
  const catalog = CATALOG_BY_ID.get(id);
  const legacy = LEGACY_BY_ID.get(id);
  if (!catalog && !legacy) return null;
  const name = titleCaseName(catalog?.name ?? legacy!.officialName);
  return {
    id,
    slug: legacy?.slug ?? null,
    label: legacy?.label ?? name,
    officialName: catalog?.name ?? legacy!.officialName,
    lat: catalog?.lat ?? legacy!.lat,
    lon: catalog?.lon ?? legacy!.lon,
    state: catalog?.state ?? 'NY',
    waterTemp: catalog?.waterTemp ?? false,
    live: catalog?.live ?? [],
  };
}

export const DEFAULT_TIDE_STATION: SaltwaterPlace = placeFromCatalog(DEFAULT_PLACE_ID) ?? fallbackPlace();

export function resolveSaltwaterPlace(raw: string | undefined): SaltwaterPlace {
  const key = raw?.trim();
  if (!key) return placeFromCatalog(DEFAULT_PLACE_ID) ?? fallbackPlace();
  if (/^\d{6,8}$/.test(key)) {
    return placeFromCatalog(key) ?? (placeFromCatalog(DEFAULT_PLACE_ID) ?? fallbackPlace());
  }
  const legacy = LEGACY_BY_SLUG.get(key.toLowerCase());
  if (legacy) return placeFromCatalog(legacy.id) ?? fallbackPlace();
  return placeFromCatalog(DEFAULT_PLACE_ID) ?? fallbackPlace();
}

/** Query param for ?station= — legacy slug when available, otherwise CO-OPS id. */
export function stationQueryParam(place: SaltwaterPlace): string {
  return place.slug ?? place.id;
}

/** The station page for a tide place. (`?station=` links on /fishing/saltwater still redirect here.) */
export function saltwaterConditionsHref(place: SaltwaterPlace): string {
  return `/fishing/saltwater/station/${encodeURIComponent(stationQueryParam(place))}`;
}

/** A station from a URL part (CO-OPS id or legacy slug), or null. No silent fallback to a default. */
export function stationFromParam(raw: string | undefined): SaltwaterPlace | null {
  const key = raw?.trim();
  if (!key) return null;
  if (/^\d{6,8}$/.test(key)) return placeFromCatalog(key);
  const legacy = LEGACY_BY_SLUG.get(key.toLowerCase());
  return legacy ? placeFromCatalog(legacy.id) : null;
}

/** @deprecated */
export const TIDE_STATIONS: SaltwaterPlace[] = [...LEGACY_BY_ID.keys()]
  .map((id) => placeFromCatalog(id))
  .filter((row): row is SaltwaterPlace => row != null);

/** @deprecated */
export function tideStation(slug: string | undefined): SaltwaterPlace {
  return resolveSaltwaterPlace(slug);
}

export function milesBetween(
  lat: number,
  lon: number,
  point: { lat: number; lon: number },
): number {
  const radius = 3958.8;
  const dLat = ((point.lat - lat) * Math.PI) / 180;
  const dLon = ((point.lon - lon) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos((lat * Math.PI) / 180) * Math.cos((point.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * radius * Math.asin(Math.sqrt(a));
}

const FALLBACK_SENSORS: SensorStation[] = [
  { id: '8531680', name: 'Sandy Hook', lat: 40.4669, lon: -74.0094 },
  { id: '8518750', name: 'The Battery', lat: 40.7006, lon: -74.0142 },
];

export function nearestSensor(lat: number, lon: number, placeId?: string): SensorStation[] {
  const seen = new Set<string>();
  const out: SensorStation[] = [];

  const push = (id: string, name: string, stationLat: number, stationLon: number) => {
    if (seen.has(id)) return;
    seen.add(id);
    out.push({ id, name: titleCaseName(name), lat: stationLat, lon: stationLon });
  };

  if (placeId) {
    const own = CATALOG_BY_ID.get(placeId);
    if (own?.waterTemp) push(own.id, own.name, own.lat, own.lon);
  }

  const withTemp = [...COOPS_NE_TIDE_CATALOG]
    .filter((station) => station.waterTemp)
    .sort((a, b) => milesBetween(lat, lon, a) - milesBetween(lat, lon, b));
  for (const station of withTemp) {
    push(station.id, station.name, station.lat, station.lon);
    if (out.length >= 6) break;
  }

  for (const sensor of FALLBACK_SENSORS) {
    push(sensor.id, sensor.name, sensor.lat, sensor.lon);
  }

  return out;
}

export type StationIndexRow = {
  id: string;
  name: string;
  state: string;
  slug: string | null;
  waterTemp: boolean;
  live: readonly CoopsLiveProduct[];
  popular: boolean;
};

export function stationIndexRows(): StationIndexRow[] {
  const popular = new Set<string>(POPULAR_STATION_IDS);
  return COOPS_NE_TIDE_CATALOG.map((station) => {
    const legacy = LEGACY_BY_ID.get(station.id);
    return {
      id: station.id,
      name: titleCaseName(station.name),
      state: station.state,
      slug: legacy?.slug ?? null,
      waterTemp: station.waterTemp,
      live: station.live ?? [],
      popular: popular.has(station.id),
    };
  });
}