import type { Map as MlMap } from 'maplibre-gl';
import { BACKCOUNTRY_INTERACTIVE_LAYER_IDS } from '@/lib/maps/layers/backcountry-meta';
import { FISHING_INTERACTIVE_LAYER_IDS } from '@/lib/maps/layers/fishing-meta';
import { PHOTO_HIT } from '@/lib/maps/layers/community-photo-layers';
import { PIN_HIT } from '@/lib/maps/layers/community-pin-layers';

const WEATHER_POPUP_LAYERS = [
  'wm-point-hit',
  'wm-point',
  'wm-avalanche-fill',
  'wm-alerts-fill',
  'wm-zones-fill',
  'wm-spc-fill',
] as const;

const COMMUNITY_POPUP_LAYERS = [PHOTO_HIT, PIN_HIT, 'explore-route-hit'] as const;

/** Layers on the unified map that already open a feature popup or community selection on tap. */
export function mapPopupHitLayerIds(map: MlMap): string[] {
  const all = [
    ...WEATHER_POPUP_LAYERS,
    ...FISHING_INTERACTIVE_LAYER_IDS,
    ...BACKCOUNTRY_INTERACTIVE_LAYER_IDS,
    ...COMMUNITY_POPUP_LAYERS,
  ];
  return all.filter((id) => Boolean(map.getLayer(id)));
}