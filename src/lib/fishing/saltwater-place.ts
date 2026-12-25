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

const CATALOG_BY_ID = new Map(COOPS_NE_TIDE_CATALOG.map((station) => [station.id, station]));

const FLAGSHIP_PLACES = [
  { id: '8510560', slug: 'montauk', label: 'Montauk', officialName: 'Montauk, Fort Pond Bay' },
  { id: '8518750', slug: 'the-battery', label: 'The Battery', officialName: 'NEW YORK (The Battery)' },
  { id: '8516945', slug: 'kings-point', label: 'Kings Point', officialName: 'Kings Point' },
  { id: '8519436', slug: 'great-kills', label: 'Great Kills', officialName: 'Great Kills Harbor' },
  { id: '8519112', slug: 'st-george', label: 'St. George', officialName: 'St. George, Staten Island' },
  { id: '8531680', slug: 'sandy-hook', label: 'Sandy Hook', officialName: 'Sandy Hook, Fort Hancock' },
  { id: '8534720', slug: 'atlantic-city', label: 'Atlantic City', officialName: 'Atlantic City (Ocean)' },
  { id: '8536110', slug: 'cape-may', label: 'Cape May', officialName: 'Cape May, ferry terminal' },
  { id: '8461490', slug: 'new-london', label: 'New London', officialName: 'NEW LONDON, State Pier' },
  { id: '8467150', slug: 'bridgeport', label: 'Bridgeport', officialName: 'BRIDGEPORT' },
  { id: '8465705', slug: 'new-haven', label: 'New Haven', officialName: 'New Haven Harbor, New Haven Reach' },
  { id: '8452660', slug: 'newport', label: 'Newport', officialName: 'NEWPORT' },
  { id: '8454000', slug: 'providence', label: 'Providence', officialName: 'Providence, State Pier no.1' },
  { id: '8443970', slug: 'boston', label: 'Boston', officialName: 'BOSTON' },
  { id: '8447930', slug: 'woods-hole', label: 'Woods Hole', officialName: 'OCEANOGRAPHIC INSTITUTION' },
  { id: '8449130', slug: 'nantucket', label: 'Nantucket', officialName: 'NANTUCKET' },
  { id: '8447435', slug: 'chatham', label: 'Chatham', officialName: 'Chatham Harbor, Aunt Lydias Cove' },
  { id: '8419870', slug: 'seavey-island', label: 'Seavey Island', officialName: 'Seavey Island' },
  { id: '8418150', slug: 'portland', label: 'Portland', officialName: 'PORTLAND' },
  { id: '8413320', slug: 'bar-harbor', label: 'Bar Harbor', officialName: 'BAR HARBOR' },
  { id: '8410140', slug: 'eastport', label: 'Eastport', officialName: 'EASTPORT' },
] as const;

const FLAGSHIP_BY_ID = new Map<string, (typeof FLAGSHIP_PLACES)[number]>(
  FLAGSHIP_PLACES.map((row) => [row.id, row]),
);

/**
 * Catalog seed stores `titleCaseName` of these NOAA names, which drops the original ALL-CAPS casing
 * that station pages still print on the predicted-tides line.
 */
export const COOPS_OFFICIAL_NAME_CASE: Readonly<Record<string, string>> = {
  '8448157': 'VINEYARD HAVEN, VINEYARD HVN HBR',
  '8455137': 'KICKAMUIT RIVER',
  '8460751': 'WEST MYSTIC, MYSTIC RIVER',
  '8468191': 'SAUGATUCK, SAUGATUCK RIVER',
  '8518962': 'TURKEY POINT, HUDSON RIVER',
  '8518995': 'ALBANY',
  '8551910': 'REEDY POINT',
  '8557380': 'LEWES (BREAKWATER HARBOR)',
};

/** NOAA station name for a catalog tide row. Flagship catalog names are short labels. */
export function officialTideStationName(id: string, catalogName: string): string {
  return FLAGSHIP_BY_ID.get(id)?.officialName ?? COOPS_OFFICIAL_NAME_CASE[id] ?? catalogName;
}

type LegacyRow = {
  id: string;
  slug: string;
  label: string;
  officialName: string;
  lat: number;
  lon: number;
};

const LEGACY_BY_ID = new Map<string, LegacyRow>(
  FLAGSHIP_PLACES.map((row) => {
    const catalog = CATALOG_BY_ID.get(row.id);
    return [
      row.id,
      {
        id: row.id,
        slug: row.slug,
        label: row.label,
        officialName: catalog?.name ?? row.officialName,
        lat: catalog?.lat ?? 0,
        lon: catalog?.lon ?? 0,
      },
    ];
  }),
);

const LEGACY_BY_SLUG = new Map<string, LegacyRow>([...LEGACY_BY_ID.values()].map((row) => [row.slug, row]));

export function flagshipBySlug(slug: string) {
  return LEGACY_BY_SLUG.get(slug.toLowerCase()) ?? null;
}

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
export const HILO_ONLY_STATIONS = new Set(['8519112']);

export const CURATED_SALTWATER_SLUGS: readonly string[] = FLAGSHIP_PLACES.map((row) => row.slug);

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

export function placeFromStation(station: {
  id: string;
  name: string;
  lat: number;
  lon: number;
  state: string;
  waterTemp: boolean;
  live: readonly CoopsLiveProduct[];
}): SaltwaterPlace {
  const legacy = LEGACY_BY_ID.get(station.id);
  const name = titleCaseName(station.name);
  return {
    id: station.id,
    slug: legacy?.slug ?? null,
    label: legacy?.label ?? name,
    officialName: station.name,
    lat: station.lat,
    lon: station.lon,
    state: station.state,
    waterTemp: station.waterTemp,
    live: station.live ?? [],
  };
}

export function placeFromCatalog(id: string): SaltwaterPlace | null {
  const catalog = CATALOG_BY_ID.get(id);
  const legacy = LEGACY_BY_ID.get(id);
  if (!catalog && !legacy) return null;
  if (catalog) return placeFromStation(catalog);
  return {
    id,
    slug: legacy!.slug,
    label: legacy!.label,
    officialName: legacy!.officialName,
    lat: legacy!.lat,
    lon: legacy!.lon,
    state: 'NY',
    waterTemp: false,
    live: [],
  };
}

export function placeFromStations(
  stations: readonly {
    id: string;
    name: string;
    lat: number;
    lon: number;
    state: string;
    waterTemp: boolean;
    live: readonly CoopsLiveProduct[];
  }[],
  id: string,
): SaltwaterPlace | null {
  const station = stations.find((row) => row.id === id);
  return station ? placeFromStation(station) : null;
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
  return stationFromParamIn(COOPS_NE_TIDE_CATALOG, raw);
}

export function stationFromParamIn(
  stations: readonly {
    id: string;
    name: string;
    lat: number;
    lon: number;
    state: string;
    waterTemp: boolean;
    live: readonly CoopsLiveProduct[];
  }[],
  raw: string | undefined,
): SaltwaterPlace | null {
  const key = raw?.trim();
  if (!key) return null;
  if (/^\d{6,8}$/.test(key)) return placeFromStations(stations, key);
  const legacy = LEGACY_BY_SLUG.get(key.toLowerCase());
  return legacy ? placeFromStations(stations, legacy.id) : null;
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
  return nearestSensorFrom(COOPS_NE_TIDE_CATALOG, lat, lon, placeId);
}

export function nearestSensorFrom(
  stations: readonly {
    id: string;
    name: string;
    lat: number;
    lon: number;
    waterTemp: boolean;
  }[],
  lat: number,
  lon: number,
  placeId?: string,
): SensorStation[] {
  const seen = new Set<string>();
  const out: SensorStation[] = [];
  const byId = new Map(stations.map((station) => [station.id, station]));

  const push = (id: string, name: string, stationLat: number, stationLon: number) => {
    if (seen.has(id)) return;
    seen.add(id);
    out.push({ id, name: titleCaseName(name), lat: stationLat, lon: stationLon });
  };

  if (placeId) {
    const own = byId.get(placeId);
    if (own?.waterTemp) push(own.id, own.name, own.lat, own.lon);
  }

  const withTemp = [...stations]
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