import type { CatalogItem } from '@/lib/catalog/types';
import { milesBetween } from '@/lib/mountain-weather/geo-miles';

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

export type NearestCatalogInput = Pick<CatalogItem, 'kind' | 'name' | 'href' | 'lat' | 'lng' | 'meta'>;

const ENTRY_KINDS: Record<NearestStationKind, CatalogItem['kind'][]> = {
  weather: ['weather_station'],
  river_gauge: ['river_gauge', 'freshwater_spot'],
  tide: ['tide_station'],
};

function pointsForKind(items: readonly NearestCatalogInput[], kind: NearestStationKind): CatalogPoint[] {
  const kinds = new Set(ENTRY_KINDS[kind]);
  const out: CatalogPoint[] = [];
  for (const item of items) {
    if (!kinds.has(item.kind)) continue;
    if (kind === 'weather' && item.meta?.snowDepthOnly === true) continue;
    if (item.lat == null || item.lng == null) continue;
    out.push({ lat: item.lat, lon: item.lng, name: item.name, href: item.href });
  }
  return out;
}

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

/** Nearest catalog station of a kind, using Postgres-backed catalog rows only. */
export function nearestCatalogStationFromItems(
  items: readonly NearestCatalogInput[],
  kind: NearestStationKind,
  lat: number,
  lng: number,
): NearestStationMatch | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const hit = nearestPoint(lat, lng, pointsForKind(items, kind), MAX_MI[kind]);
  if (!hit) return null;
  return { kind, ...hit };
}

/** Display line: `Nearest weather station: Mt. Mansfield (3.2 mi)` */
export function formatNearestStationLine(match: NearestStationMatch): string {
  return `${nearestStationLabel(match.kind)}: ${match.name} (${match.miles} mi)`;
}