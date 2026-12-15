import type { MapLegendGlyphName } from '@/lib/maps/map-legend-icon';
import { mapLegendGlyphForRow } from '@/lib/maps/map-legend-icon';
import { isPinKind, type PinKind } from '@/lib/pin-kinds';
import { MAP_LEGEND_NEW_GLYPHS } from '@/components/icons/map-legend-new-glyphs';
import type { ExpressionSpecification } from 'maplibre-gl';
import type { BackcountryKind } from '@/lib/backcountry/types';
import { BACKCOUNTRY_KIND_PAINT, BACKCOUNTRY_POINT_KINDS } from '@/lib/maps/layers/backcountry-meta';
import { FISHING_GIS_POINT_KINDS, FISHING_KIND_PAINT } from '@/lib/maps/layers/fishing-meta';
import type { FishingGisKind } from '@/lib/fishing/fishing-gis-types';

const NEW_GLYPH_SET = new Set<string>(Object.keys(MAP_LEGEND_NEW_GLYPHS));

/** MapLibre `icon-image` id for a glyph (SDF sprites registered at map boot). */
export function mapPinImageId(glyph: MapLegendGlyphName): string {
  return `bq-pin-${glyph}`;
}

export function mapPinIconSvgUrl(glyph: MapLegendGlyphName): string {
  const folder = NEW_GLYPH_SET.has(glyph) ? 'new' : 'reused';
  return `/map-pin-icons/${folder}/${glyph}.svg`;
}

/** Every glyph drawn on the map as a pin icon. */
export const MAP_PIN_GLYPHS: readonly MapLegendGlyphName[] = [
  'trail',
  'public_land',
  'shelter',
  'hut',
  'camp',
  'firetower',
  'trailhead',
  'parking',
  'view',
  'water',
  'river_gauge',
  'put_in',
  'trout',
  'stocked',
  'rules',
  'lake',
  'saltwater',
  'picks',
  'station',
  'peak',
  'mountainside',
  'road',
  'airport',
  'town',
  'observer',
  'thermometer',
  'snow',
  'webcam',
  'pin',
  'avalanche',
  'cloud_snow',
  'forecast',
  'alert',
  'photo',
  'hike',
  'run',
  'bike',
  'ski',
] as const;

const BACKCOUNTRY_KIND_GLYPH: Record<BackcountryKind, MapLegendGlyphName> = {
  trail: 'trail',
  at_trail: 'trail',
  shelter: 'shelter',
  hut: 'hut',
  campsite: 'camp',
  firetower: 'firetower',
  trailhead: 'trailhead',
  parking: 'parking',
  vista: 'view',
  water_source: 'water',
};

const FISHING_GIS_GLYPH: Partial<Record<FishingGisKind, MapLegendGlyphName>> = {
  boat_launch: 'put_in',
  fishing_pier: 'put_in',
  fishing_access: 'put_in',
  family_fishing: 'put_in',
  fishing_facility: 'put_in',
  coastal_access: 'put_in',
  trout_stream: 'trout',
  wild_trout_stream: 'trout',
  trout_reproduction: 'trout',
  wild_trout: 'trout',
  stocked_stream: 'stocked',
  stocked_lake: 'stocked',
  stocked_water: 'stocked',
  stocking_planned: 'stocked',
  kids_pond: 'stocked',
  special_regulation: 'rules',
  special_regulation_lake: 'rules',
  restricted_stream: 'rules',
  restricted_lake: 'rules',
  pfr_access: 'rules',
  streambank_fishing: 'rules',
  fish_consumption_advisory: 'rules',
  lake_guide: 'lake',
  best_fishing_lake: 'picks',
  best_fishing_stream: 'picks',
  ocean_fishing_area: 'saltwater',
  artificial_reef: 'saltwater',
  tide_station: 'river_gauge',
  harbor_met: 'river_gauge',
  harbor_water_level: 'river_gauge',
  usgs_flow: 'river_gauge',
  dec_parking: 'parking',
};

const PIN_KIND_GLYPH: Record<PinKind, MapLegendGlyphName> = {
  trailhead: 'trailhead',
  camp: 'camp',
  water: 'water',
  view: 'view',
  parking: 'parking',
  put_in: 'put_in',
  hazard: 'alert',
  crag: 'pin',
  other: 'pin',
};

export function backcountryKindGlyph(kind: string): MapLegendGlyphName {
  return BACKCOUNTRY_KIND_GLYPH[kind as BackcountryKind] ?? mapLegendGlyphForRow(kind) ?? 'pin';
}

export function fishingGisKindGlyph(kind: string): MapLegendGlyphName {
  return FISHING_GIS_GLYPH[kind as FishingGisKind] ?? 'pin';
}

export function freshwaterPlaceGlyph(placeKind: string): MapLegendGlyphName {
  if (placeKind === 'River') return 'river_gauge';
  if (placeKind === 'Lake') return 'lake';
  if (placeKind === 'Stocking') return 'stocked';
  return 'pin';
}

export function communityPinKindGlyph(category: string): MapLegendGlyphName {
  if (isPinKind(category)) return PIN_KIND_GLYPH[category];
  return 'pin';
}

const WEATHER_TYPE_GLYPH: Record<string, MapLegendGlyphName> = {
  'weather-place': 'peak',
  'weather-station': 'station',
  'weather-webcam': 'webcam',
  'weather-snow': 'snow',
  'weather-avg': 'avalanche',
  'weather-lsr': 'cloud_snow',
  'weather-observation': 'thermometer',
  'weather-forecast': 'forecast',
};

const WEATHER_STATION_DETAIL_GLYPH: Record<string, MapLegendGlyphName> = {
  'station:summit': 'peak',
  'station:mountainside': 'mountainside',
  'station:road': 'road',
  'station:airport': 'airport',
  'station:weather': 'town',
  'station:observer': 'observer',
};

export function weatherPointGlyph(type: string, detail: string | null | undefined): MapLegendGlyphName {
  if (type === 'weather-station' && detail && WEATHER_STATION_DETAIL_GLYPH[detail]) {
    return WEATHER_STATION_DETAIL_GLYPH[detail]!;
  }
  return WEATHER_TYPE_GLYPH[type] ?? 'pin';
}

/** `icon-image` expression from a feature property (values are MapLibre image ids). */
export function mapPinIconImageMatch(
  property: string,
  entries: readonly [string, MapLegendGlyphName][],
  fallback: MapLegendGlyphName = 'pin',
): ExpressionSpecification {
  const expr: unknown[] = ['match', ['get', property]];
  for (const [key, glyph] of entries) expr.push(key, mapPinImageId(glyph));
  expr.push(mapPinImageId(fallback));
  return expr as ExpressionSpecification;
}

export const BACKCOUNTRY_POINT_ICON = mapPinIconImageMatch(
  'kind',
  BACKCOUNTRY_POINT_KINDS.map((kind) => [kind, backcountryKindGlyph(kind)] as const),
);

export function backcountryPointColorExpression(): ExpressionSpecification {
  const colorExpr: unknown[] = ['match', ['get', 'kind']];
  for (const kind of BACKCOUNTRY_POINT_KINDS) {
    colorExpr.push(kind, BACKCOUNTRY_KIND_PAINT[kind].color);
  }
  colorExpr.push(BACKCOUNTRY_KIND_PAINT.shelter.color);
  return colorExpr as ExpressionSpecification;
}

const FISHING_RING_KINDS = ['stocking_planned', 'fish_consumption_advisory', 'harbor_water_level'] as const;

export const FISHING_GIS_POINT_ICON = mapPinIconImageMatch(
  'kind',
  FISHING_GIS_POINT_KINDS.map((kind) => [kind, fishingGisKindGlyph(kind)] as const),
);

export function fishingGisPointColorExpression(): ExpressionSpecification {
  const colorExpr: unknown[] = ['match', ['get', 'kind']];
  for (const kind of FISHING_GIS_POINT_KINDS) {
    const paint = FISHING_KIND_PAINT[kind];
    colorExpr.push(kind, paint.ring ? '#ffffff' : paint.color);
  }
  colorExpr.push(FISHING_KIND_PAINT.boat_launch.color);
  return colorExpr as ExpressionSpecification;
}

const FISHING_RING_KINDS_LITERAL: ExpressionSpecification = [
  'literal',
  [...FISHING_RING_KINDS],
];

export function fishingGisPointIconColor(): ExpressionSpecification {
  const solid = fishingGisPointColorExpression();
  return ['case', ['in', ['get', 'kind'], FISHING_RING_KINDS_LITERAL], '#ffffff', solid];
}

export function fishingGisPointIconHaloColor(): ExpressionSpecification {
  return [
    'match',
    ['get', 'kind'],
    'stocking_planned',
    FISHING_KIND_PAINT.stocking_planned.color,
    'fish_consumption_advisory',
    FISHING_KIND_PAINT.fish_consumption_advisory.color,
    'harbor_water_level',
    FISHING_KIND_PAINT.harbor_water_level.color,
    '#1a1714',
  ];
}

export function fishingGisPointIconHaloWidth(): ExpressionSpecification {
  return ['case', ['in', ['get', 'kind'], FISHING_RING_KINDS_LITERAL], 3, 2.25];
}

/** Weather `wm-points` layer icons from feature `type` and station `detail`. */
export function weatherPointIconImage(): ExpressionSpecification {
  const stationIcon: ExpressionSpecification = [
    'match',
    ['get', 'detail'],
    'station:summit',
    mapPinImageId('peak'),
    'station:mountainside',
    mapPinImageId('mountainside'),
    'station:road',
    mapPinImageId('road'),
    'station:airport',
    mapPinImageId('airport'),
    'station:weather',
    mapPinImageId('town'),
    'station:observer',
    mapPinImageId('observer'),
    mapPinImageId('station'),
  ];
  return [
    'match',
    ['get', 'type'],
    'weather-place',
    mapPinImageId('peak'),
    'weather-station',
    stationIcon,
    'weather-webcam',
    mapPinImageId('webcam'),
    'weather-snow',
    mapPinImageId('snow'),
    'weather-avg',
    mapPinImageId('avalanche'),
    'weather-lsr',
    mapPinImageId('cloud_snow'),
    'weather-observation',
    mapPinImageId('thermometer'),
    'weather-forecast',
    mapPinImageId('forecast'),
    mapPinImageId('pin'),
  ];
}

export const COMMUNITY_PIN_KIND_ICON = mapPinIconImageMatch(
  'pinKind',
  (['trailhead', 'camp', 'water', 'view', 'parking', 'put_in', 'hazard', 'crag', 'other'] as const).map(
    (kind) => [kind, communityPinKindGlyph(kind)] as const,
  ),
);