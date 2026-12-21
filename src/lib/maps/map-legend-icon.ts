import type { GlyphName } from '@/components/icons/Icon';
import type { MapLegendNewGlyphName } from '@/components/icons/map-legend-new-glyphs';

/** Glyph key for a map legend row (`src/components/icons/map-legend-new-glyphs` or `glyphs.tsx`). */
export type MapLegendGlyphName = MapLegendNewGlyphName | GlyphName;

const ROW_TO_GLYPH: Record<string, MapLegendGlyphName> = {
  // Backcountry
  trails: 'trail',
  challenge_peaks: 'mountainside',
  public_land: 'public_land',
  shelter: 'shelter',
  hut: 'hut',
  camping: 'camp',
  campsite: 'camp',
  firetower: 'firetower',
  trailhead: 'trailhead',
  parking: 'parking',
  vista: 'view',
  water_source: 'water',
  park_boundary: 'boundary',

  // Fishing
  conditions: 'river_gauge',
  river_gauges: 'river_gauge',
  tides_harbors: 'saltwater',
  depth: 'lake',
  access: 'put_in',
  angler_parking: 'parking',
  trout: 'trout',
  stocked: 'stocked',
  rules: 'rules',
  lakes: 'lake',
  ocean: 'saltwater',
  picks: 'picks',

  // Weather — points
  places: 'pin',
  stations: 'station',
  webcams: 'webcam',
  snow: 'snow',
  'avg-guidance': 'avalanche',
  'lsr-snow': 'cloud_snow',
  observations: 'thermometer',
  forecast: 'forecast',

  // Weather — station types
  'station:summit': 'peak',
  'station:mountainside': 'mountainside',
  'station:road': 'road',
  'station:airport': 'airport',
  'station:weather': 'town',
  'station:observer': 'observer',

  // Weather — shaded areas
  alerts: 'alert',
  'winter-storm-impacts': 'storm',
  avalanche: 'zone_avalanche',
  'forecast-zones': 'forecast_zones',
  'spc-outlook': 'storm',
  'air-quality': 'air_quality',

  // Weather — background imagery
  'imagery:radar': 'radar',
  'imagery:satellite': 'satellite',
  'imagery:goes-color': 'satellite',
  'imagery:goes-ir': 'satellite_ir',
  'imagery:goes-lightning': 'lightning',
  'imagery:rain-24h': 'rain',
  'imagery:nohrsc': 'snow_ground',
  'imagery:forecast-temperature': 'temp_ahead',
  'imagery:ndfd-temp-3h': 'temp_ahead',
  'imagery:ndfd-temp-24h': 'temp_ahead',
  'imagery:smoke': 'smoke',

  // Community
  photos: 'photo',
  routes: 'route',
  'route-group:foot': 'hike',
  'route-group:run': 'run',
  'route-group:bike': 'bike',
  'route-group:snow': 'ski',
};

/** Legend rows with no icon yet (mockup: not drawn). */
const NO_ICON_ROWS = new Set(['pins']);

export function mapLegendGlyphForRow(rowId: string): MapLegendGlyphName | null {
  if (NO_ICON_ROWS.has(rowId) || rowId.startsWith('pin:')) return null;
  return ROW_TO_GLYPH[rowId] ?? null;
}