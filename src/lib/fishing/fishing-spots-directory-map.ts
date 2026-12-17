import { nearestCatalogStation } from '@/lib/nearest-catalog-station';
import { WATER_PIN_COLOR } from '@/lib/fishing/water-places';
import type { MapPopupModel } from '@/lib/maps/popup-model';
import type { FreshwaterRow } from '@/lib/fishing/freshwater-rows';
import type { SaltwaterRow } from '@/lib/fishing/saltwater-rows';

export const FRESHWATER_MAP_PIN_COLOR = WATER_PIN_COLOR.River;
export const SALTWATER_MAP_PIN_COLOR = WATER_PIN_COLOR.Lake;

export type MapPinRow = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  color: string;
};

export function freshwaterMapPins(rows: FreshwaterRow[]): MapPinRow[] {
  return rows.flatMap((row) => {
    if (row.lat == null || row.lon == null) return [];
    const color =
      row.kind === 'Lake' || row.kind === 'Stocked water' || row.kind === 'Planned stocking'
        ? WATER_PIN_COLOR.Lake
        : row.kind === 'Stocking'
          ? WATER_PIN_COLOR.Stocking
          : WATER_PIN_COLOR.River;
    return [{ id: row.id, name: row.name, lat: row.lat, lng: row.lon, color }];
  });
}

export function saltwaterMapPins(rows: SaltwaterRow[]): MapPinRow[] {
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    lat: row.lat,
    lng: row.lon,
    color: SALTWATER_MAP_PIN_COLOR,
  }));
}

export function fishingSpotsGeoJson(pins: MapPinRow[]): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: 'FeatureCollection',
    features: pins.map((pin) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [pin.lng, pin.lat] },
      properties: { rowId: pin.id, color: pin.color },
    })),
  };
}

export function freshwaterRowPopupModel(row: FreshwaterRow): MapPopupModel {
  const links: MapPopupModel['links'] = [];
  if (row.href && !row.external) links.push({ kind: 'page', label: 'Freshwater page', href: row.href });
  else if (row.href && row.external) links.push({ kind: 'source', label: 'Official source', href: row.href, external: true });
  const gauge =
    row.lat != null && row.lon != null ? nearestCatalogStation('river_gauge', row.lat, row.lon) : null;
  if (gauge) links.push({ kind: 'page', label: 'Nearest gauge', href: gauge.href });
  const details = [row.kind, row.stateLabel, row.status].filter(Boolean) as string[];
  return {
    title: row.name,
    kindLabel: 'Freshwater spot',
    subtitle: row.county ?? undefined,
    details: details.length ? details : undefined,
    links,
    at: row.lat != null && row.lon != null ? { lat: row.lat, lng: row.lon } : undefined,
    hideGridForecastChip: true,
  };
}

export function saltwaterRowPopupModel(row: SaltwaterRow): MapPopupModel {
  const links: MapPopupModel['links'] = [];
  if (row.href && !row.external) links.push({ kind: 'page', label: 'Fishing spot', href: row.href });
  if (row.tide) links.push({ kind: 'page', label: row.tide.label, href: row.tide.href });
  const details = [row.kind, row.stateLabel, row.county].filter(Boolean) as string[];
  return {
    title: row.name,
    kindLabel: 'Saltwater spot',
    subtitle: row.town ?? undefined,
    details: details.length ? details : undefined,
    links,
    at: { lat: row.lat, lng: row.lon },
    hideGridForecastChip: true,
  };
}