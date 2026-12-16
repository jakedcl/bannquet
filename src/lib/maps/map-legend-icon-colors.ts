import { isActivity, mapColorForActivity } from '@/lib/activities';
import { backcountryMapLegendSwatch } from '@/lib/maps/backcountry-map-legend';
import { communityMapLegendSwatch } from '@/lib/maps/community-map-legend';
import { fishingMapLegendSwatch } from '@/lib/maps/fishing-map-legend';
import type { BackcountryLegendEntryId } from '@/lib/maps/layers/backcountry-meta';
import type { FishingLegendRowId } from '@/lib/maps/layers/fishing-meta';
import type { MapLegendSwatch } from '@/lib/maps/map-legend';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';
import { mapLayerRegistryEntry } from '@/lib/maps/registry';
import { UNIFIED_ROUTE_ACTIVITY_PREFIX } from '@/lib/maps/unified-map-legend-migrate';
import { weatherMapLegendSwatch } from '@/lib/maps/weather-map-legend';

/** Same swatch builders the per-map legends use, keyed by saved layer / member id. */
export function mapLegendSwatchForMemberId(id: string): MapLegendSwatch | null {
  if (id.startsWith(UNIFIED_ROUTE_ACTIVITY_PREFIX)) {
    const activity = id.slice(UNIFIED_ROUTE_ACTIVITY_PREFIX.length);
    if (isActivity(activity)) {
      const dashed = activity === 'hike' || activity === 'walk' || activity === 'run' || activity === 'trail_run';
      return { kind: 'line', color: mapColorForActivity(activity), dashed };
    }
    return null;
  }

  const entry = mapLayerRegistryEntry(id);
  if (entry?.backcountry) {
    return backcountryMapLegendSwatch({
      id: entry.id as BackcountryLegendEntryId,
      label: entry.label,
      color: entry.backcountry.color,
      variant: entry.backcountry.variant,
    });
  }
  if (entry?.fishing?.role === 'catalog') {
    const fishing = entry.fishing;
    return fishingMapLegendSwatch({
      id: entry.id,
      label: entry.label,
      color: fishing.color,
      row: fishing.rowId as FishingLegendRowId,
      variant: fishing.variant,
    });
  }
  if (entry?.weather) {
    return weatherMapLegendSwatch(id as MapLegendGroupId);
  }
  if (entry?.community) {
    return communityMapLegendSwatch(id as MapLegendGroupId);
  }

  return null;
}

/** Paint colors for a legend layer icon (one swatch). */
export function mapLegendIconColorsFromSwatch(swatch: MapLegendSwatch): readonly string[] {
  switch (swatch.kind) {
    case 'dot':
      return [swatch.color];
    case 'line':
      return [swatch.color];
    case 'fill':
      return [swatch.color];
    case 'gradient':
      return swatch.stops.length > 0 ? swatch.stops : ['#444444'];
    default:
      return ['#444444'];
  }
}

/** Distinct colors for every member layer (collapsed unified rows). */
export function mapLegendIconColorsForMembers(memberIds: readonly string[]): readonly string[] {
  const seen = new Set<string>();
  const colors: string[] = [];
  for (const id of memberIds) {
    const swatch = mapLegendSwatchForMemberId(id);
    if (!swatch) continue;
    for (const color of mapLegendIconColorsFromSwatch(swatch)) {
      if (seen.has(color)) continue;
      seen.add(color);
      colors.push(color);
    }
  }
  return colors;
}

export function mapLegendIconPaint(
  swatch: MapLegendSwatch | undefined,
  memberIds: readonly string[] | undefined,
): { colors: readonly string[]; dashed?: boolean; gradient?: boolean } {
  const memberColors =
    memberIds && memberIds.length > 1 ? mapLegendIconColorsForMembers(memberIds) : null;
  const colors =
    memberColors && memberColors.length > 0
      ? memberColors
      : swatch
        ? mapLegendIconColorsFromSwatch(swatch)
        : [];

  const dashed = swatch?.kind === 'line' ? swatch.dashed : undefined;
  const gradient = swatch?.kind === 'gradient';
  return { colors, dashed, gradient };
}

/** Hard-stop linear gradient so each member pin color reads as its own band on the icon. */
export function mapLegendIconGradientStops(colors: readonly string[]): string {
  if (colors.length <= 1) return colors[0] ?? 'currentColor';
  const stops: string[] = [];
  for (let i = 0; i < colors.length; i += 1) {
    const start = (i / colors.length) * 100;
    const end = ((i + 1) / colors.length) * 100;
    const color = colors[i] ?? colors[0];
    stops.push(`${color} ${start}%`, `${color} ${end}%`);
  }
  return `linear-gradient(to right, ${stops.join(', ')})`;
}