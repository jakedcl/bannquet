import {
  FISHING_COMMUNITY_PUTIN_LAYER,
  FISHING_PARKING_LAYER,
  FISHING_GIS_POINTS_HIT_LAYER,
  FISHING_GIS_POINTS_LAYER,
  layerId,
} from '@/lib/maps/layers/fishing-meta';
import { backcountryPopupModel } from '@/lib/maps/layers/backcountry-popup';
import {
  fishingCommunityPutInPopupModel,
  fishingGisPopupModel,
  fishingParkingPopupModel,
  fishingPlacePopupModel,
  safeFishingPopupModel,
} from '@/lib/maps/layers/fishing-popup';
import { PHOTO_HIT } from '@/lib/maps/layers/community-photo-layers';
import { PIN_HIT } from '@/lib/maps/layers/community-pin-layers';
import { popupLngLatFromFeature, type BuildMapPopupModel, type MapPopupHit } from '@/lib/maps/map-popup-types';
import type { MapPopupModel } from '@/lib/maps/popup-model';
import { weatherAlertPopupModel, weatherPopupModel } from '@/lib/maps/objects/weather-popup';

const COMMUNITY_HIT_LAYERS = new Set([PIN_HIT, PHOTO_HIT, 'explore-route-hit']);

const buildWeatherPopup: BuildMapPopupModel = (hit, lngLat) => {
  const props = (hit.feature.properties ?? {}) as Record<string, string | null>;
  const layer = hit.layerId;
  const at = popupLngLatFromFeature(hit.feature, lngLat);
  if (layer === 'wm-point-hit' || layer === 'wm-point') {
    const [lng, lat] =
      hit.feature.geometry?.type === 'Point'
        ? [(hit.feature.geometry as GeoJSON.Point).coordinates[0]!, (hit.feature.geometry as GeoJSON.Point).coordinates[1]!]
        : [lngLat.lng, lngLat.lat];
    return weatherPopupModel({
      type: props.type ?? '',
      name: props.name ?? 'Details',
      href: props.href ?? null,
      detail: props.detail || null,
      stationKind: props.stationKind || null,
      liveDetail: props.liveDetail || null,
      source: props.source || null,
      objectId: props.id ?? null,
      challengeLists: props.challengeLists ? String(props.challengeLists).split(' · ').filter(Boolean) : [],
      lat,
      lng,
    });
  }
  if (layer === 'wm-avalanche-fill') {
    return weatherPopupModel({
      type: 'weather-avalanche',
      name: props.name ?? 'Avalanche zone',
      href: props.href ?? null,
      detail: null,
      source: props.source ?? null,
      ...at,
    });
  }
  if (layer === 'wm-alerts-fill') {
    return weatherAlertPopupModel({
      event: props.event ?? 'Alert',
      severity: props.severity ?? null,
      headline: props.headline ?? null,
      areaDesc: props.areaDesc ?? null,
      effective: props.effective ?? props.onset ?? null,
      expires: props.expires ?? props.ends ?? null,
      ...at,
    });
  }
  if (layer === 'wm-zones-fill') {
    return weatherPopupModel({
      type: 'weather-zone',
      name: props.zoneId ? `Forecast zone ${props.zoneId}` : 'Forecast zone',
      href: null,
      detail: null,
      source: 'NWS',
      ...at,
    });
  }
  if (layer === 'wm-spc-fill') {
    return weatherPopupModel({
      type: 'weather-spc',
      name: props.LABEL2 ?? props.LABEL ?? 'Storm outlook',
      href: null,
      detail: null,
      source: 'SPC',
      ...at,
    });
  }
  return null;
};

const buildFishingPopup: BuildMapPopupModel = (hit, lngLat) => {
  const properties = (hit.feature.properties ?? {}) as Record<string, string>;
  const at = popupLngLatFromFeature(hit.feature, lngLat);
  const layer = hit.layerId;
  if (layer === layerId('River') || layer === layerId('Lake') || layer === layerId('Stocking')) {
    return safeFishingPopupModel(() => fishingPlacePopupModel(properties, at));
  }
  if (layer === FISHING_PARKING_LAYER) {
    return safeFishingPopupModel(() => fishingParkingPopupModel(properties, at));
  }
  if (layer === FISHING_COMMUNITY_PUTIN_LAYER) {
    return safeFishingPopupModel(() => fishingCommunityPutInPopupModel(properties, at));
  }
  if (!properties.kind) return null;
  const featureIdValue = hit.feature.id != null ? String(hit.feature.id) : undefined;
  return safeFishingPopupModel(() => fishingGisPopupModel(properties, featureIdValue, at));
};

const buildBackcountryPopup: BuildMapPopupModel = (hit, lngLat) => {
  const properties = hit.feature.properties;
  if (!properties?.kind) return null;
  const at = popupLngLatFromFeature(hit.feature, lngLat);
  return backcountryPopupModel({ properties: properties as Record<string, string>, ...at });
};

/** Turn one map hit into a popup model (community hits are built from explore items instead). */
export function buildUnifiedMapPopupModel(hit: MapPopupHit, lngLat: { lng: number; lat: number }): MapPopupModel | null {
  if (COMMUNITY_HIT_LAYERS.has(hit.layerId)) return null;
  const layer = hit.layerId;
  if (layer.startsWith('wm-')) return buildWeatherPopup(hit, lngLat);
  if (
    layer.startsWith('bannquet-fishing')
    || layer === FISHING_PARKING_LAYER
    || layer === FISHING_COMMUNITY_PUTIN_LAYER
    || layer === FISHING_GIS_POINTS_LAYER
    || layer === FISHING_GIS_POINTS_HIT_LAYER
  ) {
    return buildFishingPopup(hit, lngLat);
  }
  if (layer.startsWith('bannquet-backcountry')) return buildBackcountryPopup(hit, lngLat);
  return null;
}

export { COMMUNITY_HIT_LAYERS };