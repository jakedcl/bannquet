import { WATER_PIN_COLOR } from '@/lib/fishing/water-places';
import { formatPlaceTemp } from '@/lib/mountain-weather/hub-glance';
import {
  placeMapNowPhrase,
  placeMapPopupDetailLines,
  popupWindLine,
} from '@/lib/mountain-weather/popup-condition-lines';
import { WEATHER_MAP_PIN_COLORS } from '@/lib/maps/objects/weather-map-paint';
import type { MapPopupModel } from '@/lib/maps/popup-model';
import type { PlaceBrowseTableRow } from '@/lib/places-browse-data';
import type { PlaceKind } from '@/lib/places-directory';

export const PLACE_KIND_MAP_LABELS: Record<PlaceKind, string> = {
  mountain: 'Mountain',
  freshwater: 'Freshwater gauge',
  saltwater: 'Saltwater hub',
};

/** Pin colors for the curated places map (match weather / fishing map semantics). */
export const PLACE_KIND_PIN_COLORS: Record<PlaceKind, string> = {
  mountain: WEATHER_MAP_PIN_COLORS['weather-place'] ?? '#8b4513',
  freshwater: WATER_PIN_COLOR.River,
  saltwater: WATER_PIN_COLOR.Lake,
};

export function placeDirectoryMapPins(rows: PlaceBrowseTableRow[]): PlaceBrowseTableRow[] {
  return rows.filter((row) => {
    const { lat, lng } = row;
    return Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
  });
}

export function placesDirectoryGeoJson(
  rows: PlaceBrowseTableRow[],
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  const features = placeDirectoryMapPins(rows).map((row) => ({
    type: 'Feature' as const,
    geometry: { type: 'Point' as const, coordinates: [row.lng, row.lat] as [number, number] },
    properties: {
      rowId: row.id,
      color: PLACE_KIND_PIN_COLORS[row.kind],
    },
  }));
  return { type: 'FeatureCollection', features };
}

export function placeBrowseRowPopupModel(row: PlaceBrowseTableRow): MapPopupModel {
  const details = placeMapPopupDetailLines({
    phrase: row.hasForecast ? placeMapNowPhrase(row.tempF, true) : null,
    tempF: row.tempF,
    wind: popupWindLine(row.wind),
    alert: row.alert?.event ?? null,
  });
  if (row.snow?.label) details.push(row.snow.label);
  if (row.elevationFt != null) details.push(`${row.elevationFt.toLocaleString('en-US')} ft elevation`);
  if (row.kind !== 'mountain' && !row.hasForecast && details.length === 0) {
    details.push('Open the place page for gauge or marine readings');
  }

  const reading =
    row.hasForecast && row.tempF != null
      ? {
          value: formatPlaceTemp(row.tempF),
          label: 'Grid now',
          tag: 'Forecast' as const,
        }
      : undefined;

  const subtitle = [row.sectionTitle, row.stateName].filter(Boolean).join(' · ') || undefined;

  return {
    title: row.name,
    kindLabel: PLACE_KIND_MAP_LABELS[row.kind],
    subtitle,
    reading,
    details: details.length ? details : undefined,
    links: [{ kind: 'page', label: 'Place page', href: row.href }],
    at: { lat: row.lat, lng: row.lng },
    hideGridForecastChip: true,
  };
}