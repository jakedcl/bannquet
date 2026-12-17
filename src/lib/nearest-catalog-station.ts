import { COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog';
import { WATER_STATIONS_GEOJSON } from '@/lib/maps/generated/water-stations-geojson';
import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import { stationDirectory } from '@/lib/mountain-weather/station-directory';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { stationPagePath } from '@/lib/mountain-weather/station-links';

export type NearestStationKind = 'weather' | 'river_gauge' | 'tide';

export type NearestStationMatch = {
  kind: NearestStationKind;
  name: string;
  href: string;
  /** Straight-line miles, one decimal. */
  miles: number;
};

const MAX_MI: Record<NearestStationKind, number> = {
  weather: 20,
  river_gauge: 15,
  tide: 15,
};

const KIND_LABEL: Record<NearestStationKind, string> = {
  weather: 'Nearest weather station',
  river_gauge: 'Nearest river gauge',
  tide: 'Nearest tide station',
};

export function nearestStationLabel(kind: NearestStationKind): string {
  return KIND_LABEL[kind];
}

function tenth(miles: number): number {
  return Math.round(miles * 10) / 10;
}

type CatalogPoint = { lat: number; lon: number; name: string; href: string };

function nearestPoint(
  lat: number,
  lng: number,
  points: readonly CatalogPoint[],
  maxMi: number,
): { name: string; href: string; miles: number } | null {
  let best: { name: string; href: string; miles: number } | null = null;
  for (const point of points) {
    const miles = milesBetween(lat, lng, point.lat, point.lon);
    if (miles > maxMi) continue;
    if (!best || miles < best.miles) {
      best = { name: point.name, href: point.href, miles: tenth(miles) };
    }
  }
  return best;
}

let weatherCatalog: CatalogPoint[] | null = null;

function weatherStationCatalog(): CatalogPoint[] {
  if (weatherCatalog) return weatherCatalog;
  const out: CatalogPoint[] = [];
  for (const station of stationDirectory()) {
    if (station.snowDepthOnly) continue;
    const loc = stationLocation(station.id);
    if (!loc) continue;
    out.push({
      lat: loc.lat,
      lon: loc.lon,
      name: station.name,
      href: stationPagePath(station.id),
    });
  }
  weatherCatalog = out;
  return out;
}

let riverCatalog: CatalogPoint[] | null = null;

function riverGaugeCatalog(): CatalogPoint[] {
  if (riverCatalog) return riverCatalog;
  riverCatalog = WATER_STATIONS_GEOJSON.features
    .filter((feature) => {
      const props = feature.properties;
      if (!props || props.kind !== 'river') return false;
      return typeof props.href === 'string' && /^\/fishing\/\d+$/.test(props.href);
    })
    .map((feature) => {
      const [lon, lat] = feature.geometry.coordinates as [number, number];
      const props = feature.properties!;
      return {
        lat,
        lon,
        name: String(props.name),
        href: String(props.href),
      };
    });
  return riverCatalog;
}

let tideCatalog: CatalogPoint[] | null = null;

function tideStationCatalog(): CatalogPoint[] {
  if (tideCatalog) return tideCatalog;
  tideCatalog = COOPS_NE_TIDE_CATALOG.map((station) => ({
    lat: station.lat,
    lon: station.lon,
    name: station.name,
    href: `/fishing/saltwater/station/${encodeURIComponent(station.id)}`,
  }));
  return tideCatalog;
}

function catalogFor(kind: NearestStationKind): CatalogPoint[] {
  if (kind === 'weather') return weatherStationCatalog();
  if (kind === 'river_gauge') return riverGaugeCatalog();
  return tideStationCatalog();
}

/** One 1-to-1 nearest station for a map/index object kind, or null past the distance cap. */
export function nearestCatalogStation(
  kind: NearestStationKind,
  lat: number,
  lng: number,
): NearestStationMatch | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const hit = nearestPoint(lat, lng, catalogFor(kind), MAX_MI[kind]);
  if (!hit) return null;
  return { kind, ...hit };
}

/** Display line: `Nearest weather station: Mt. Mansfield (3.2 mi)` */
export function formatNearestStationLine(match: NearestStationMatch): string {
  return `${nearestStationLabel(match.kind)}: ${match.name} (${match.miles} mi)`;
}