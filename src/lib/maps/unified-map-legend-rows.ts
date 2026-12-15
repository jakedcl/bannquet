import { ACTIVITIES } from '@/lib/activities';
import { backcountryMapLegendSwatch } from '@/lib/maps/backcountry-map-legend';
import { BACKCOUNTRY_LEGEND_ENTRIES } from '@/lib/maps/layers/backcountry-meta';
import {
  FISHING_LEGEND_ROWS,
  fishingLegendRowEntries,
} from '@/lib/maps/layers/fishing-meta';
import type { MapLegendSwatch } from '@/lib/maps/map-legend';
import { fishingMapLegendSwatch } from '@/lib/maps/fishing-map-legend';
import { MAP_LAYER_GROUPS } from '@/lib/maps/registry';
import { weatherMapLegendSwatch } from '@/lib/maps/weather-map-legend';
import {
  WEATHER_BACKGROUND_IDS,
  WEATHER_STATION_TYPE_IDS,
  type WeatherBackgroundId,
} from '@/lib/maps/registry/derive-weather';
import type { WeatherControls } from '@/lib/maps/objects/weather-controls';
import { unifiedRouteActivityId } from '@/lib/maps/unified-map-legend-migrate';

export const UNIFIED_CAMPING_ROW_ID = 'camping';
export const UNIFIED_PUBLIC_LAND_ROW_ID = 'public_land';
export const UNIFIED_RIVER_GAUGES_ROW_ID = 'river_gauges';
export const UNIFIED_TIDES_HARBORS_ROW_ID = 'tides_harbors';
export const UNIFIED_ROUTES_ROW_ID = 'routes';
export const UNIFIED_SATELLITE_BG_ID = 'imagery:satellite';
export const UNIFIED_FORECAST_TEMP_BG_ID = 'imagery:forecast-temperature';
export const UNIFIED_AVALANCHE_ROW_ID = 'avalanche-unified';

/** Collapsed row ids tucked under the single More block on `/map`. */
export const UNIFIED_LEGEND_MORE_ROW_IDS = new Set([
  'vista',
  'firetower',
  'water_source',
  'rules',
  UNIFIED_RIVER_GAUGES_ROW_ID,
  UNIFIED_TIDES_HARBORS_ROW_ID,
  'ocean',
  'depth',
  'forecast-zones',
  'spc-outlook',
  'air-quality',
  UNIFIED_SATELLITE_BG_ID,
  'imagery:goes-lightning',
  'imagery:rain-24h',
  UNIFIED_FORECAST_TEMP_BG_ID,
  'imagery:smoke',
]);

const SATELLITE_MEMBER_BG: readonly WeatherBackgroundId[] = ['imagery:goes-color', 'imagery:goes-ir'];
const FORECAST_TEMP_MEMBER_BG: readonly WeatherBackgroundId[] = ['imagery:ndfd-temp-3h', 'imagery:ndfd-temp-24h'];

export type UnifiedCollapsedRowSpec = {
  id: string;
  topic: (typeof MAP_LAYER_GROUPS)[number];
  label: string;
  detail?: string;
  hint?: string;
  memberIds: readonly string[];
  selectionKind: 'checkbox' | 'radio';
  /** Row id used for the layer icon glyph map. */
  iconRowId: string;
  swatch?: MapLegendSwatch;
  /** Only count these ids; when omitted uses memberIds. */
  countIds?: readonly string[];
  /** Sum GIS kinds at most once (lake_guide shading). */
  dedupeLakeGuide?: boolean;
};

function fishingRowMembers(rowId: (typeof FISHING_LEGEND_ROWS)[number]['id']): string[] {
  return fishingLegendRowEntries(rowId).map((entry) => entry.id);
}

function backcountryEntrySwatch(id: string): MapLegendSwatch {
  const entry = BACKCOUNTRY_LEGEND_ENTRIES.find((row) => row.id === id);
  if (!entry) return { kind: 'dot', color: '#444' };
  return backcountryMapLegendSwatch(entry);
}

function fishingRowSwatch(rowId: (typeof FISHING_LEGEND_ROWS)[number]['id']): MapLegendSwatch {
  const row = FISHING_LEGEND_ROWS.find((r) => r.id === rowId);
  const entry = row ? fishingLegendRowEntries(row.id).find((e) => e.id === row.swatchEntryId) : null;
  if (entry) return fishingMapLegendSwatch(entry);
  return { kind: 'dot', color: '#444' };
}

/** Approved collapsed legend rows on `/map`, in display order. */
export const UNIFIED_COLLAPSED_ROW_SPECS: readonly UnifiedCollapsedRowSpec[] = [
  {
    id: UNIFIED_CAMPING_ROW_ID,
    topic: 'Backcountry',
    label: 'Camping',
    detail: 'Lean-to / shelter · Hut / lodge · Primitive campsite',
    memberIds: ['shelter', 'hut', 'campsite'],
    selectionKind: 'checkbox',
    iconRowId: 'campsite',
    swatch: backcountryEntrySwatch('campsite'),
  },
  {
    id: 'trailhead',
    topic: 'Backcountry',
    label: 'Trailhead',
    memberIds: ['trailhead'],
    selectionKind: 'checkbox',
    iconRowId: 'trailhead',
    swatch: backcountryEntrySwatch('trailhead'),
  },
  {
    id: 'parking',
    topic: 'Backcountry',
    label: 'Parking',
    detail: 'Trail parking and fishing parking, one row',
    memberIds: ['parking'],
    selectionKind: 'checkbox',
    iconRowId: 'parking',
    swatch: backcountryEntrySwatch('parking'),
  },
  {
    id: 'trails',
    topic: 'Backcountry',
    label: 'Trails',
    memberIds: ['trails'],
    selectionKind: 'checkbox',
    iconRowId: 'trails',
    swatch: backcountryEntrySwatch('trails'),
  },
  {
    id: UNIFIED_PUBLIC_LAND_ROW_ID,
    topic: 'Backcountry',
    label: 'Public land',
    detail: 'Open public land shading and park boundaries',
    memberIds: ['public_land', 'park_boundary'],
    selectionKind: 'checkbox',
    iconRowId: 'public_land',
    swatch: backcountryEntrySwatch('public_land'),
    countIds: ['public_land', 'park_boundary'],
  },
  {
    id: 'vista',
    topic: 'Backcountry',
    label: 'Scenic vista',
    memberIds: ['vista'],
    selectionKind: 'checkbox',
    iconRowId: 'vista',
    swatch: backcountryEntrySwatch('vista'),
  },
  {
    id: 'firetower',
    topic: 'Backcountry',
    label: 'Fire tower / lookout',
    memberIds: ['firetower'],
    selectionKind: 'checkbox',
    iconRowId: 'firetower',
    swatch: backcountryEntrySwatch('firetower'),
  },
  {
    id: 'water_source',
    topic: 'Backcountry',
    label: 'Water source',
    memberIds: ['water_source'],
    selectionKind: 'checkbox',
    iconRowId: 'water_source',
    swatch: backcountryEntrySwatch('water_source'),
  },
  {
    id: 'access',
    topic: 'Fish',
    label: 'Water access',
    detail:
      'Boat launches, access sites, fishing piers, coastal / shore access, community put-ins, family-friendly fishing, fish & wildlife facilities',
    memberIds: fishingRowMembers('access'),
    selectionKind: 'checkbox',
    iconRowId: 'access',
    swatch: fishingRowSwatch('access'),
    countIds: ['access'],
  },
  {
    id: 'stocked',
    topic: 'Fish',
    label: 'Stocked',
    detail:
      'Stocking reports, recently stocked water, planned stocking, stocked streams, stocked lakes, kids fishing ponds',
    memberIds: fishingRowMembers('stocked'),
    selectionKind: 'checkbox',
    iconRowId: 'stocked',
    swatch: fishingRowSwatch('stocked'),
    countIds: ['stocked'],
  },
  {
    id: 'lakes',
    topic: 'Fish',
    label: 'Lakes',
    detail: 'Lake pins, plus coldwater, warmwater, and cold-and-warm lake shading',
    memberIds: fishingRowMembers('lakes'),
    selectionKind: 'checkbox',
    iconRowId: 'lakes',
    swatch: fishingRowSwatch('lakes'),
    countIds: fishingRowMembers('lakes'),
    dedupeLakeGuide: true,
  },
  {
    id: 'trout',
    topic: 'Fish',
    label: 'Trout water',
    detail:
      'Trout streams, wild trout streams, wild trout reproduction, wild trout water, and best fishing waters',
    memberIds: [...fishingRowMembers('trout'), 'best_fishing'],
    selectionKind: 'checkbox',
    iconRowId: 'trout',
    swatch: fishingRowSwatch('trout'),
    countIds: ['trout'],
  },
  {
    id: 'rules',
    topic: 'Fish',
    label: 'Rules',
    detail:
      'Special regulations, restricted waters, public fishing rights, streambank fishing, fish consumption advisory',
    memberIds: fishingRowMembers('rules'),
    selectionKind: 'checkbox',
    iconRowId: 'rules',
    swatch: fishingRowSwatch('rules'),
    countIds: ['rules'],
  },
  {
    id: UNIFIED_RIVER_GAUGES_ROW_ID,
    topic: 'Fish',
    label: 'River gauges',
    detail: 'River gauge · More river gauges',
    memberIds: ['river', 'usgs_flow'],
    selectionKind: 'checkbox',
    iconRowId: 'conditions',
    swatch: fishingMapLegendSwatch({
      id: 'river',
      label: 'River gauge',
      color: '#1a6b8a',
      row: 'conditions',
      variant: 'line',
    }),
    countIds: ['river', 'usgs_flow'],
  },
  {
    id: UNIFIED_TIDES_HARBORS_ROW_ID,
    topic: 'Fish',
    label: 'Tides & harbors',
    detail: 'Tide stations · Harbor weather · Harbor water level',
    memberIds: ['tide_station', 'harbor_met', 'harbor_water_level'],
    selectionKind: 'checkbox',
    iconRowId: 'ocean',
    swatch: fishingMapLegendSwatch({
      id: 'tide_station',
      label: 'Tide station',
      color: '#3a6a7a',
      row: 'ocean',
    }),
    countIds: ['tide_station', 'harbor_met', 'harbor_water_level'],
  },
  {
    id: 'ocean',
    topic: 'Fish',
    label: 'Ocean',
    detail: 'Ocean fishing areas · Artificial reef',
    hint: 'Artificial reef has no published count',
    memberIds: fishingRowMembers('ocean'),
    selectionKind: 'checkbox',
    iconRowId: 'ocean',
    swatch: fishingRowSwatch('ocean'),
    countIds: ['ocean_fishing_area'],
  },
  {
    id: 'depth',
    topic: 'Fish',
    label: 'Lake & coastal depth',
    memberIds: ['depth'],
    selectionKind: 'checkbox',
    iconRowId: 'depth',
    swatch: fishingMapLegendSwatch({
      id: 'depth',
      label: 'Lake & coastal depth',
      color: '#1a6b8a',
      row: 'conditions',
      variant: 'depth',
    }),
  },
  {
    id: 'places',
    topic: 'Weather',
    label: 'Places',
    detail: 'Forecast at any point uses these same 90 spots',
    memberIds: ['places', 'forecast'],
    selectionKind: 'checkbox',
    iconRowId: 'places',
    swatch: weatherMapLegendSwatch('places'),
    countIds: ['places'],
  },
  {
    id: 'stations',
    topic: 'Weather',
    label: 'Weather stations',
    detail:
      'Summit, mountainside, road, airport, valley / town, volunteer observer, and latest readings',
    memberIds: ['stations', 'observations', ...WEATHER_STATION_TYPE_IDS],
    selectionKind: 'checkbox',
    iconRowId: 'stations',
    swatch: weatherMapLegendSwatch('stations'),
    countIds: ['stations'],
  },
  {
    id: 'webcams',
    topic: 'Weather',
    label: 'Cameras',
    memberIds: ['webcams'],
    selectionKind: 'checkbox',
    iconRowId: 'webcams',
    swatch: weatherMapLegendSwatch('webcams'),
  },
  {
    id: 'snow',
    topic: 'Weather',
    label: 'Snow',
    detail: 'Snow stations and snowfall reports from the last 14 days',
    memberIds: ['snow', 'lsr-snow'],
    selectionKind: 'checkbox',
    iconRowId: 'snow',
    swatch: weatherMapLegendSwatch('snow'),
    countIds: ['snow', 'lsr-snow'],
  },
  {
    id: 'imagery:nohrsc',
    topic: 'Weather',
    label: 'Snow on the ground',
    memberIds: ['imagery:nohrsc'],
    selectionKind: 'radio',
    iconRowId: 'imagery:nohrsc',
    swatch: weatherMapLegendSwatch('imagery:nohrsc'),
  },
  {
    id: 'alerts',
    topic: 'Weather',
    label: 'Weather alerts',
    memberIds: ['alerts'],
    selectionKind: 'radio',
    iconRowId: 'alerts',
    swatch: weatherMapLegendSwatch('alerts'),
  },
  {
    id: UNIFIED_AVALANCHE_ROW_ID,
    topic: 'Weather',
    label: 'Avalanche',
    detail: 'Avalanche weather guidance and avalanche forecast zones',
    memberIds: ['avg-guidance', 'avalanche'],
    selectionKind: 'checkbox',
    iconRowId: 'avg-guidance',
    swatch: weatherMapLegendSwatch('avg-guidance'),
    countIds: ['avg-guidance', 'avalanche'],
  },
  {
    id: 'imagery:radar',
    topic: 'Weather',
    label: 'Radar',
    memberIds: ['imagery:radar'],
    selectionKind: 'radio',
    iconRowId: 'imagery:radar',
    swatch: weatherMapLegendSwatch('imagery:radar'),
  },
  {
    id: 'forecast-zones',
    topic: 'Weather',
    label: 'Forecast areas',
    hint: 'Currently returning 1 shape',
    memberIds: ['forecast-zones'],
    selectionKind: 'radio',
    iconRowId: 'forecast-zones',
    swatch: weatherMapLegendSwatch('forecast-zones'),
  },
  {
    id: 'spc-outlook',
    topic: 'Weather',
    label: 'Storm outlook',
    memberIds: ['spc-outlook'],
    selectionKind: 'radio',
    iconRowId: 'spc-outlook',
    swatch: weatherMapLegendSwatch('spc-outlook'),
  },
  {
    id: 'air-quality',
    topic: 'Weather',
    label: 'Air quality',
    memberIds: ['air-quality'],
    selectionKind: 'radio',
    iconRowId: 'air-quality',
    swatch: weatherMapLegendSwatch('air-quality'),
  },
  {
    id: UNIFIED_SATELLITE_BG_ID,
    topic: 'Weather',
    label: 'Satellite',
    detail: 'True colour and infrared',
    memberIds: SATELLITE_MEMBER_BG,
    selectionKind: 'radio',
    iconRowId: 'imagery:goes-color',
    swatch: weatherMapLegendSwatch('imagery:goes-color'),
  },
  {
    id: 'imagery:goes-lightning',
    topic: 'Weather',
    label: 'Lightning',
    memberIds: ['imagery:goes-lightning'],
    selectionKind: 'radio',
    iconRowId: 'imagery:goes-lightning',
    swatch: weatherMapLegendSwatch('imagery:goes-lightning'),
  },
  {
    id: 'imagery:rain-24h',
    topic: 'Weather',
    label: 'Rain, last 24 hours',
    memberIds: ['imagery:rain-24h'],
    selectionKind: 'radio',
    iconRowId: 'imagery:rain-24h',
    swatch: weatherMapLegendSwatch('imagery:rain-24h'),
  },
  {
    id: UNIFIED_FORECAST_TEMP_BG_ID,
    topic: 'Weather',
    label: 'Forecast temperature',
    detail: '3 hours ahead and 24 hours ahead',
    memberIds: FORECAST_TEMP_MEMBER_BG,
    selectionKind: 'radio',
    iconRowId: 'imagery:ndfd-temp-3h',
    swatch: weatherMapLegendSwatch('imagery:ndfd-temp-3h'),
  },
  {
    id: 'imagery:smoke',
    topic: 'Weather',
    label: 'Smoke, model forecast',
    memberIds: ['imagery:smoke'],
    selectionKind: 'radio',
    iconRowId: 'imagery:smoke',
    swatch: weatherMapLegendSwatch('imagery:smoke'),
  },
  {
    id: 'photos',
    topic: 'Community',
    label: 'Photos',
    memberIds: ['photos'],
    selectionKind: 'checkbox',
    iconRowId: 'photos',
  },
  {
    id: UNIFIED_ROUTES_ROW_ID,
    topic: 'Community',
    label: 'Routes',
    detail: 'Hike, walk, run, trail run, bike, ski, and snowboard',
    memberIds: ACTIVITIES.map((activity) => unifiedRouteActivityId(activity)),
    selectionKind: 'checkbox',
    iconRowId: 'routes',
    swatch: { kind: 'line', color: '#2d5a27', dashed: true },
  },
];

const SPEC_BY_ID = new Map(UNIFIED_COLLAPSED_ROW_SPECS.map((spec) => [spec.id, spec]));

/** First row id in the list whose members include this saved layer id. */
export function unifiedCollapsedRowForMember(memberId: string): string | null {
  for (const spec of UNIFIED_COLLAPSED_ROW_SPECS) {
    if (spec.memberIds.includes(memberId)) return spec.id;
  }
  return null;
}

export function unifiedCollapsedRowSpec(id: string): UnifiedCollapsedRowSpec | undefined {
  return SPEC_BY_ID.get(id);
}

export function unifiedCollapsedRowMemberIds(id: string): readonly string[] {
  return SPEC_BY_ID.get(id)?.memberIds ?? [];
}

const LAKE_GUIDE_FILL_IDS = new Set(['lake_cold', 'lake_warm', 'lake_mixed']);

export function unifiedCollapsedRowCount(
  spec: UnifiedCollapsedRowSpec,
  totals: Readonly<Record<string, number>>,
  fishingRowTotals?: Readonly<Record<string, number>>,
): number | undefined {
  if (spec.countIds?.length === 1 && fishingRowTotals && spec.countIds[0] in fishingRowTotals) {
    return fishingRowTotals[spec.countIds[0]];
  }
  const countKeys = spec.countIds ?? spec.memberIds;
  if (spec.dedupeLakeGuide) {
    let pinSum = 0;
    let guideOnce = 0;
    for (const id of countKeys) {
      const value = totals[id];
      if (value == null) continue;
      if (LAKE_GUIDE_FILL_IDS.has(id)) guideOnce = Math.max(guideOnce, value);
      else pinSum += value;
    }
    const total = pinSum + guideOnce;
    return total > 0 ? total : undefined;
  }
  let sum = 0;
  let any = false;
  for (const id of countKeys) {
    if (fishingRowTotals && id in fishingRowTotals && !totals[id]) {
      sum += fishingRowTotals[id] ?? 0;
      any = true;
      continue;
    }
    if (!(id in totals)) continue;
    sum += totals[id] ?? 0;
    any = true;
  }
  return any && sum > 0 ? sum : undefined;
}

export function unifiedCollapsedRowChecked(
  spec: UnifiedCollapsedRowSpec,
  checked: ReadonlySet<string>,
  weatherControls: WeatherControls,
): boolean {
  if (spec.id === UNIFIED_AVALANCHE_ROW_ID) {
    return weatherControls.points.has('avg-guidance') || weatherControls.area === 'avalanche';
  }
  if (spec.id === UNIFIED_SATELLITE_BG_ID) {
    return SATELLITE_MEMBER_BG.some((id) => weatherControls.background === id);
  }
  if (spec.id === UNIFIED_FORECAST_TEMP_BG_ID) {
    return FORECAST_TEMP_MEMBER_BG.some((id) => weatherControls.background === id);
  }
  if (spec.id === 'stations') {
    return weatherControls.points.has('stations');
  }
  if (spec.selectionKind === 'radio') {
    if (spec.memberIds.some((id) => WEATHER_BACKGROUND_IDS.includes(id as WeatherBackgroundId))) {
      return spec.memberIds.includes(weatherControls.background ?? '');
    }
    return spec.memberIds.includes(weatherControls.area ?? '');
  }
  if (spec.id === UNIFIED_ROUTES_ROW_ID) {
    const routeMembers = spec.memberIds.filter((id) => checked.has(id));
    return routeMembers.length > 0;
  }
  return spec.memberIds.some((id) => checked.has(id));
}