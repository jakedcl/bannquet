import { mapColorForActivity, isActivity } from '@/lib/activities';
import { NEUTRAL_PIN_COLOR } from '@/lib/maps/map';
import { PIN_DOT_FILL } from '@/lib/maps/map-pin-dot';
import type { MapData } from '@/lib/posts';
import type { SceneLine, SceneMarks, ScenePin } from '@/lib/maps/map-scene/types';
import { isPreviewLatLng, PAGE_PREVIEW_NEAR_CAP } from '@/lib/maps/page-preview';

function simplifyLine(coords: [number, number][], max = 32): [number, number][] {
  if (coords.length <= max) return coords;
  const stride = Math.ceil((coords.length - 1) / (max - 1));
  const out: [number, number][] = [];
  for (let i = 0; i < coords.length - 1; i += stride) out.push(coords[i]!);
  const last = coords[coords.length - 1]!;
  if (out.length === 0 || out[out.length - 1] !== last) out.push(last);
  return out;
}

function pinColorFromProps(props: Record<string, unknown>): string {
  if (typeof props.color === 'string' && props.color.length > 0) return props.color;
  const activity = props.activity ? String(props.activity) : null;
  if (activity && isActivity(activity)) return mapColorForActivity(activity);
  if (props.trackId) {
    const act = activity && isActivity(activity) ? activity : 'walk';
    return mapColorForActivity(act);
  }
  if (props.kind === 'photo' || String(props.href ?? '').includes('/photos/')) return NEUTRAL_PIN_COLOR;
  return PIN_DOT_FILL;
}

function lineColorFromProps(props: Record<string, unknown>): string {
  if (typeof props.color === 'string' && props.color.length > 0) return props.color;
  const activity = props.activity ? String(props.activity) : null;
  if (activity && isActivity(activity)) return mapColorForActivity(activity);
  return mapColorForActivity('walk');
}

/** Community map marks from `loadMapDataNear` (viewer-aware route ends already cut server-side). */
export function communityMarksFromMapData(data: MapData): SceneMarks {
  const pins: ScenePin[] = [];
  for (const feature of data.points.features) {
    if (feature.geometry.type !== 'Point') continue;
    const [lng, lat] = feature.geometry.coordinates;
    if (typeof lng !== 'number' || typeof lat !== 'number' || !isPreviewLatLng(lat, lng)) continue;
    const props = (feature.properties ?? {}) as Record<string, unknown>;
    const id = String(props.trackId || props.href || `${lng},${lat}`);
    pins.push({ id, lat, lng, color: pinColorFromProps(props) });
  }
  const lines: SceneLine[] = [];
  for (const feature of data.lines.features) {
    if (feature.geometry.type !== 'LineString') continue;
    const coords = feature.geometry.coordinates as [number, number][];
    if (coords.length < 2) continue;
    const props = (feature.properties ?? {}) as Record<string, unknown>;
    const id = String(props.trackId || props.href || `line-${lines.length}`);
    lines.push({
      id,
      coordinates: simplifyLine(coords),
      color: lineColorFromProps(props),
    });
  }
  return {
    pins: pins.slice(0, PAGE_PREVIEW_NEAR_CAP),
    lines: lines.slice(0, PAGE_PREVIEW_NEAR_CAP),
  };
}