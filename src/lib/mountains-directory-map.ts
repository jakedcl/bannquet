import type { NearestStationMatch } from '@/lib/catalog/nearest-station';
import type { MapPopupModel } from '@/lib/maps/popup-model';
import { CHALLENGE_PEAK_MAP_COLOR } from '@/lib/maps/challenge-peaks-map-meta';
import type { MountainBrowseRow } from '@/lib/mountains-browse';
import { mtnForecastPopupLinkNote } from '@/lib/mountain-weather/mtn-point-catalog';

export const MOUNTAIN_MAP_PIN_COLOR = CHALLENGE_PEAK_MAP_COLOR;

export function mountainBrowseMapPins(rows: MountainBrowseRow[]): MountainBrowseRow[] {
  return rows.filter((row) => Number.isFinite(row.lat) && Number.isFinite(row.lng));
}

export function mountainsDirectoryGeoJson(rows: MountainBrowseRow[]): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: 'FeatureCollection',
    features: mountainBrowseMapPins(rows).map((row) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [row.lng, row.lat] },
      properties: { rowId: row.id, color: MOUNTAIN_MAP_PIN_COLOR },
    })),
  };
}

export function mountainBrowseRowPopupModel(
  row: MountainBrowseRow & { nearestWeather?: NearestStationMatch | null },
): MapPopupModel {
  const nearest = row.nearestWeather ?? null;
  const details: string[] = [];
  if (row.elevationFt != null) {
    details.push(`${row.elevationFt.toLocaleString('en-US')} ft elevation`);
  }
  if (row.lists.length) details.push(row.lists.join(' · '));
  if (nearest) {
    details.push(`${nearest.name} weather station · ${nearest.miles} mi`);
  }

  const links: MapPopupModel['links'] = [{ kind: 'page', label: 'Mountain page', href: row.detailHref }];
  if (row.placeHref && row.placeHref !== row.detailHref) {
    links.unshift({
      kind: 'page',
      label: 'Forecast dashboard',
      href: row.placeHref,
      note: mtnForecastPopupLinkNote(row.id) ?? undefined,
    });
  }
  if (nearest) {
    links.push({ kind: 'page', label: 'Nearest station', href: nearest.href });
  }
  for (const slug of row.peakSlugs) {
    links.push({ kind: 'page', label: 'Peak check-off', href: `/peaks/${slug}` });
  }

  const subtitle = [row.sectionTitle, row.stateName].filter(Boolean).join(' · ') || undefined;

  return {
    title: row.name,
    kindLabel: 'Mountain',
    subtitle,
    details: details.length ? details : undefined,
    links,
    at: { lat: row.lat, lng: row.lng },
    hideGridForecastChip: true,
  };
}