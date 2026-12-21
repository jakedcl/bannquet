import { avalancheBindingForPlace } from '@/lib/mountain-weather/avalanche-bindings';
import { snowMeasuredBindingsForPlace } from '@/lib/mountain-weather/snow-measured-bindings';
import { sourceBindingForPlace } from '@/lib/mountain-weather/source-bindings';

/** Whether this mountain catalog place should offer the Snow tab (not used on fishing place pages). */
export function placeShowsSnowTab(placeId: string): boolean {
  if (avalancheBindingForPlace(placeId)) return true;
  if (snowMeasuredBindingsForPlace(placeId).length > 0) return true;
  const src = sourceBindingForPlace(placeId);
  if (src?.avg) return true;
  return false;
}