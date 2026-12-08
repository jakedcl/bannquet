import { SOURCE_REGISTRY } from '@/lib/mountain-weather/registry';
import { sourceCatalog } from '@/lib/mountain-weather/source-catalog';

export type WeatherMapInventoryRow = {
  sourceId: string;
  name: string;
  /** Legend / layer toggle id when the source draws on the map or appears in the side list under a layer. */
  layerId: string | null;
  /** Shown in the weather map side list (including link-only rows). */
  sideList: boolean;
  /** Why there is no map pin; null when it is mapped or is a pure registry row. */
  unmappedReason: string | null;
};

const LAYER_BY_SOURCE_ID: Record<string, string> = {
  'nws-grid-baseline': 'forecast',
  'nws-alerts-active-ne': 'alerts',
  'avalanche-map-layer-mwac': 'avalanche',
  'avalanche-map-layer-nysac': 'avalanche',
  'nws-btv-avg': 'avg-guidance',
  'nws-gyx-avg': 'avg-guidance',
  'nohrsc-station-snowdepth-ne': 'snow',
  'compass-ne-ess': 'stations',
  'mwo-mesonet': 'stations',
  'nys-mesonet': 'stations',
  'asrc-whiteface-summit': 'stations',
  'weatherlink-public': 'stations',
  'uasrc-whiteface-timelapse': 'webcams',
  'airnow-aqi': 'air-quality',
  'nws-zone-geojson': 'forecast-zones',
  'spc-convective-outlook': 'spc-outlook',
  'usdm-county-drought': 'drought',
  'nws-ridge-ne-mosaic': 'imagery',
  'goes19-ne-geocolor': 'imagery',
  'goes19-ne-glm': 'imagery',
  'wpc-pwpf-prob-snow': 'imagery',
  'nohrsc-northeast-index': 'imagery',
  'nerfc-snow-ops-images': 'imagery',
};

const UNMAPPED_REASON: Record<string, string> = {
  'nws-ridge-ne-mosaic': 'Regional radar mosaic is a time-series image, not point geometry (see Weather maps hub).',
  'goes19-ne-geocolor': 'Satellite image tile, not georeferenced vectors on this map.',
  'goes19-ne-glm': 'Lightning density image, not point geometry.',
  'wpc-pwpf-prob-snow': 'WPC probability graphics are PNGs without map vectors.',
  'nohrsc-northeast-index': 'NOHRSC modeled layers are image products.',
  'nerfc-snow-ops-images': 'NERFC snow graphics are image products.',
  'usno-rstt-oneday': 'Sun and moon tables have no coordinates.',
  'nws-btv-afd': 'Forecaster discussion text for an office, not a single map location.',
  'nws-aly-afd': 'Forecaster discussion text for an office, not a single map location.',
  'nws-gyx-afd': 'Forecaster discussion text for an office, not a single map location.',
  'nws-car-afd': 'Forecaster discussion text for an office, not a single map location.',
  'nws-btv-hwo': 'Hazardous weather outlook text, not geometry.',
  'nws-btv-rec': 'Recreation forecast text product, not a map pin.',
  'nws-aly-rec': 'Recreation forecast text product, not a map pin.',
  'nws-gyx-rec': 'Recreation forecast text product, not a map pin.',
  'nws-car-rec': 'Recreation forecast text product, not a map pin.',
  'nws-aly-fzl': 'Freezing level text product (not shown on place pages).',
  'nws-gyx-fzl': 'Freezing level text product (not shown on place pages).',
  'nws-gyx-all-locations': 'Office XML narrative; place pins carry the catalog coordinates.',
  'nws-car-all-locations': 'Office XML narrative; place pins carry the catalog coordinates.',
  'nws-btv-mtn-standard': 'Mountain forecast table keyed to catalog places, not separate pins.',
  'nws-btv-mtn-enhanced': 'Mountain forecast table keyed to catalog places, not separate pins.',
  'nws-aly-mtn-standard': 'Mountain forecast table keyed to catalog places, not separate pins.',
  'nws-aly-mtn-enhanced': 'Mountain forecast table keyed to catalog places, not separate pins.',
  'nws-btv-balloon': 'Balloon wind forecast is not a geographic overlay.',
  'nws-btv-mansfield-profile': 'Elevation profile chart for Mansfield, not a map layer.',
  'nws-btv-mmn-snow-climatology': 'Climatology table, not geometry.',
};

const CONFIG_LAYERS: WeatherMapInventoryRow[] = [
  {
    sourceId: 'config-places',
    name: 'Weather place catalog',
    layerId: 'places',
    sideList: true,
    unmappedReason: null,
  },
  {
    sourceId: 'config-station-directory',
    name: 'Stations directory (all sources)',
    layerId: 'stations',
    sideList: true,
    unmappedReason: null,
  },
  {
    sourceId: 'config-webcams',
    name: 'Webcam registry',
    layerId: 'webcams',
    sideList: true,
    unmappedReason: null,
  },
  {
    sourceId: 'config-snow-depth-stations',
    name: 'Snow depth table stations',
    layerId: 'snow',
    sideList: true,
    unmappedReason: null,
  },
  {
    sourceId: 'config-avalanche-geometry',
    name: 'Avalanche center forecast zones (MWAC, NYSAC)',
    layerId: 'avalanche',
    sideList: true,
    unmappedReason: null,
  },
  {
    sourceId: 'config-avalanche-avg-points',
    name: 'NWS avalanche weather guidance (AVG) points',
    layerId: 'avg-guidance',
    sideList: true,
    unmappedReason: null,
  },
  {
    sourceId: 'config-road-stations',
    name: 'Road weather stations (Compass)',
    layerId: 'stations',
    sideList: true,
    unmappedReason: null,
  },
  {
    sourceId: 'iem-lsr-snow',
    name: 'IEM local storm reports (snowfall, 14d)',
    layerId: 'lsr-snow',
    sideList: true,
    unmappedReason: null,
  },
  {
    sourceId: 'measured-conditions',
    name: 'Live station observations (all readers on Stations page)',
    layerId: 'observations',
    sideList: false,
    unmappedReason: null,
  },
];

/** Every registered reader plus config-backed layers for PR docs and tests. */
export function weatherMapInventory(): WeatherMapInventoryRow[] {
  const { rows, stationCount } = sourceCatalog();
  const fromRegistry: WeatherMapInventoryRow[] = rows.map((row) => {
    const layerId = LAYER_BY_SOURCE_ID[row.id] ?? null;
    const unmappedReason =
      UNMAPPED_REASON[row.id]
      ?? (layerId === 'imagery' ? 'Image product without vector overlay on this map.' : null)
      ?? (layerId ? null : 'No map geometry; use place, station, or hub pages.');
    return {
      sourceId: row.id,
      name: row.name,
      layerId,
      sideList: Boolean(unmappedReason || layerId),
      unmappedReason,
    };
  });

  fromRegistry.push({
    sourceId: 'nws-station-readers',
    name: `Per-station NWS observation readers (${stationCount} stations)`,
    layerId: 'stations',
    sideList: false,
    unmappedReason: null,
  });

  for (const [id] of Object.entries(SOURCE_REGISTRY)) {
    if (fromRegistry.some((row) => row.sourceId === id)) continue;
    if (id.startsWith('nws-station-') && id !== 'nws-station-mmnv1') continue;
    fromRegistry.push({
      sourceId: id,
      name: id,
      layerId: LAYER_BY_SOURCE_ID[id] ?? null,
      sideList: true,
      unmappedReason:
        UNMAPPED_REASON[id]
        ?? (LAYER_BY_SOURCE_ID[id] === 'imagery' ? 'Image product without vector overlay on this map.' : null)
        ?? (LAYER_BY_SOURCE_ID[id] ? null : 'No map geometry.'),
    });
  }

  return [...CONFIG_LAYERS, ...fromRegistry].sort(
    (a, b) => a.name.localeCompare(b.name) || a.sourceId.localeCompare(b.sourceId),
  );
}

export function weatherMapInventoryUnmapped(): WeatherMapInventoryRow[] {
  return weatherMapInventory().filter((row) => row.unmappedReason);
}