import type { WeatherBackgroundId } from './objects/weather-controls';

/**
 * Background pictures the weather map can draw as a tile layer. All are free public services and are credited
 * on /sources. A picture not listed here (chance of snow, river forecast snow maps) is only
 * published as a plain image with no map position, so the map links to the Radar page for it instead.
 */
export type WeatherRasterTiles = {
  /** MapLibre tile URL; the WMS ones use the `{bbox-epsg-3857}` token. */
  tiles: string[];
  tileSize: 256;
  maxzoom: number;
  opacity: number;
  /** Short credit shown in the map's attribution corner. */
  attribution: string;
  /** Radar only: tile URLs for one moment, so the map can step through the last hour. */
  tilesAtTime?: (iso: string) => string[];
};

/** How many radar frames the loop holds and how far apart they are. */
export const RADAR_LOOP = { frames: 6, stepMinutes: 10, latencyMinutes: 10 } as const;

/** ISO times for the radar loop, oldest first: ends a little behind now so the newest frame has data. */
export function radarFrameTimes(now: number = Date.now()): string[] {
  const step = RADAR_LOOP.stepMinutes * 60_000;
  const newest = Math.floor((now - RADAR_LOOP.latencyMinutes * 60_000) / step) * step;
  return Array.from({ length: RADAR_LOOP.frames }, (_, i) =>
    new Date(newest - (RADAR_LOOP.frames - 1 - i) * step).toISOString().replace('.000Z', 'Z'),
  );
}

const NOAA_ARCGIS = (path: string, layer: number) =>
  `https://mapservices.weather.noaa.gov/raster/rest/services/${path}/MapServer/export?bbox={bbox-epsg-3857}` +
  `&bboxSR=3857&imageSR=3857&size=256,256&layers=show:${layer}&format=png32&transparent=true&f=image`;

const NOWCOAST_WMS = (workspace: string, layer: string, time?: string) =>
  `https://nowcoast.noaa.gov/geoserver/${workspace}/wms?service=WMS&version=1.3.0&request=GetMap&layers=${layer}` +
  '&styles=&format=image/png&transparent=true&crs=EPSG:3857&width=256&height=256&bbox={bbox-epsg-3857}' +
  (time ? `&time=${time}` : '');

export const WEATHER_RASTER_TILES: Partial<Record<WeatherBackgroundId, WeatherRasterTiles>> = {
  'imagery:radar': {
    tiles: [NOWCOAST_WMS('weather_radar', 'base_reflectivity_mosaic')],
    tileSize: 256,
    maxzoom: 12,
    opacity: 0.7,
    attribution: 'Radar: NOAA / NWS nowCOAST',
    tilesAtTime: (iso) => [NOWCOAST_WMS('weather_radar', 'base_reflectivity_mosaic', iso)],
  },
  'imagery:goes-ir': {
    tiles: [
      'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/GOES-East_ABI_Band13_Clean_Infrared/default/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png',
    ],
    tileSize: 256,
    maxzoom: 6,
    opacity: 0.8,
    attribution: 'Infrared satellite: NOAA GOES-East via NASA GIBS',
  },
  'imagery:rain-24h': {
    tiles: [NOAA_ARCGIS('obs/rfc_qpe', 25)],
    tileSize: 256,
    maxzoom: 12,
    opacity: 0.7,
    attribution: 'Rain: NWS River Forecast Centers (observed)',
  },
  'imagery:nohrsc': {
    tiles: [NOAA_ARCGIS('snow/NOHRSC_Snow_Analysis', 0)],
    tileSize: 256,
    maxzoom: 12,
    opacity: 0.75,
    attribution: 'Snow depth: NOAA NOHRSC',
  },
  'imagery:goes-color': {
    tiles: [
      'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/GOES-East_ABI_GeoColor/default/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png',
    ],
    tileSize: 256,
    maxzoom: 7,
    opacity: 0.85,
    attribution: 'Satellite: NOAA GOES-East via NASA GIBS',
  },
  'imagery:goes-lightning': {
    tiles: [NOWCOAST_WMS('lightning_detection', 'ldn_lightning_strike_density')],
    tileSize: 256,
    maxzoom: 12,
    opacity: 0.85,
    attribution: 'Lightning: NOAA / NWS nowCOAST',
  },
};

export function weatherRasterTiles(id: string | null): WeatherRasterTiles | null {
  if (!id) return null;
  return WEATHER_RASTER_TILES[id as WeatherBackgroundId] ?? null;
}
