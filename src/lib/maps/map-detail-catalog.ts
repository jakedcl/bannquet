import { loadCatalogItemById } from '@/lib/catalog/load-by-id';
import type { CatalogItem, CatalogKind } from '@/lib/catalog/types';
import { enrichFishingStationPopup } from '@/lib/fishing/enrich-fishing-station-popup';
import { findWebcamInCatalog } from '@/lib/catalog/load-webcams.server';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { fishingGisPopupModel } from '@/lib/maps/layers/fishing-popup';
import { weatherMapObjectsFromConfig } from '@/lib/maps/objects/weather-map-catalog.server';
import { pointFromGeometry } from '@/lib/maps/objects/location';
import { weatherPopupModel } from '@/lib/maps/objects/weather-popup';
import type { MapPopupModel } from '@/lib/maps/popup-model';
import { parseMapDetailSelection } from '@/lib/maps/map-detail-selection';
import { popupModelToDetail, type MapDetailPayload } from '@/lib/maps/map-detail-types';

const KIND_LABEL: Partial<Record<CatalogKind, string>> = {
  mountain: 'Mountain',
  peak: 'Peak',
  weather_place: 'Mountain forecast',
  weather_station: 'Weather station',
  webcam: 'Webcam',
  river_gauge: 'River gauge',
  tide_station: 'Tide station',
  freshwater_spot: 'Fishing spot',
  saltwater_spot: 'Saltwater spot',
  place: 'Place',
};

function catalogSubtitle(item: CatalogItem): string | undefined {
  const state = item.state?.toUpperCase();
  const region = item.region;
  const regionParts = region?.split(/\s*·\s*/).map((part) => part.toUpperCase()) ?? [];
  if (region && state && regionParts.includes(state)) return region;
  const parts = [region, state].filter(Boolean);
  return parts.length ? parts.join(' · ') : undefined;
}

function baseCatalogModel(item: CatalogItem): MapPopupModel {
  const details: string[] = [];
  if (item.elevationFt != null) {
    details.push(`${item.elevationFt.toLocaleString('en-US')} ft elevation`);
  }
  if (item.tags.length) details.push(item.tags.join(' · '));

  const at =
    item.lat != null && item.lng != null ? { lat: item.lat, lng: item.lng } : undefined;

  return {
    title: item.name,
    kindLabel: KIND_LABEL[item.kind] ?? 'Place',
    subtitle: catalogSubtitle(item),
    details: details.length ? details : undefined,
    links: [{ kind: 'page', label: 'Open full page', href: item.href }],
    at,
    hideGridForecastChip: item.kind === 'mountain' || item.kind === 'weather_place' || item.kind === 'peak',
  };
}

async function enrichRiverOrTide(item: CatalogItem): Promise<MapPopupModel> {
  if (item.lat == null || item.lng == null || !item.sourceId) return baseCatalogModel(item);
  const kind = item.kind === 'river_gauge' ? 'usgs_flow' : 'tide_station';
  try {
    const enriched = await enrichFishingStationPopup({
      kind,
      objectId: item.sourceId,
      lon: item.lng,
      lat: item.lat,
      name: item.name,
    });
    return fishingGisPopupModel(
      {
        kind,
        name: item.name,
        detail: enriched.detail ?? '',
        sourceNote: enriched.sourceNote ?? '',
        href: item.href,
      },
      item.sourceId,
      { lat: item.lat, lng: item.lng },
    );
  } catch {
    return baseCatalogModel(item);
  }
}

async function enrichWeatherStation(item: CatalogItem, model: MapPopupModel): Promise<MapPopupModel> {
  const stationId = item.sourceId ?? item.slug;
  if (!stationId) return model;
  const loc = await stationLocation(stationId);
  const objects = await weatherMapObjectsFromConfig();
  const match = objects.find((object) => {
    if (object.type !== 'weather-station') return false;
    return object.id === stationId || object.id === `station-${stationId}`;
  });
  if (!match) return model;
  const pt = pointFromGeometry(match.geometry);
  if (!pt) return model;
  return weatherPopupModel({
    type: match.type,
    name: item.name,
    href: item.href,
    detail: match.status ?? '',
    stationKind: match.status,
    liveDetail: match.liveDetail ?? null,
    source: match.source ?? null,
    lat: loc?.lat ?? pt.lat,
    lng: loc?.lon ?? pt.lng,
  });
}

async function enrichWebcam(item: CatalogItem, model: MapPopupModel): Promise<MapPopupModel> {
  const cam = item.sourceId ? await findWebcamInCatalog(item.sourceId) : null;
  if (!cam) return model;
  return {
    ...model,
    webcamId: cam.id,
    photoUrl: cam.stillUrl,
    source: { name: cam.operator, href: cam.viewUrl ?? undefined },
    links: [
      { kind: 'page', label: 'Webcam page', href: item.href },
      ...(cam.stillUrl ? [{ kind: 'source' as const, label: 'Source image', href: cam.stillUrl, external: true }] : []),
    ],
  };
}

export async function findCatalogItem(selectedId: string): Promise<CatalogItem | null> {
  return loadCatalogItemById(selectedId);
}

export async function mapDetailFromCatalogSelection(selected: string): Promise<MapDetailPayload | null> {
  const parsed = parseMapDetailSelection(selected);
  if (!parsed || parsed.scope !== 'catalog') return null;
  const item = await findCatalogItem(parsed.id);
  if (!item) return null;

  let model = baseCatalogModel(item);
  if (item.kind === 'weather_station') model = await enrichWeatherStation(item, model);
  else if (item.kind === 'webcam') model = await enrichWebcam(item, model);
  else if (item.kind === 'river_gauge' || item.kind === 'tide_station') {
    model = await enrichRiverOrTide(item);
  }

  return popupModelToDetail(model, parsed);
}