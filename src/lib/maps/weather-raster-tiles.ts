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
  /** Time-enabled model services: tile URLs for the current hour (the server needs a time or it shows its last forecast hour). */
  tilesNow?: (nowMs: number) => string[];
  /**
   * What the picture is, so the map can say so under the list. Observed and live pictures are the default;
   * `forecast` is an NWS forecast, `model` is a computer model forecast. Nothing here is calculated by Bannquet.
   */
  kind?: 'forecast' | 'model';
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

const NOAA_IMAGE_SERVER = (path: string, time?: number) =>
  `https://mapservices.weather.noaa.gov/raster/rest/services/${path}/ImageServer/exportImage?bbox={bbox-epsg-3857}` +
  '&bboxSR=3857&imageSR=3857&size=256,256&format=png32&transparent=true&f=image' +
  (time === undefined ? '' : `&time=${time}`);

/** The start of the current hour, so every tile in a view asks for the same time and the server can cache it. */
export function hourStartMs(now: number = Date.now()): number {
  return Math.floor(now / 3_600_000) * 3_600_000;
}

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
  'imagery:goes-airmass': {
    tiles: [
      'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/GOES-East_ABI_Air_Mass/default/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png',
    ],
    tileSize: 256,
    maxzoom: 6,
    opacity: 0.8,
    attribution: 'Air mass satellite: NOAA GOES-East via NASA GIBS',
  },
  'imagery:ims-snow': {
    tiles: [NOAA_IMAGE_SERVER('obs/usnic_ims_snow_ice_1km')],
    tileSize: 256,
    maxzoom: 12,
    opacity: 0.75,
    attribution: 'Snow and ice cover: U.S. National Ice Center IMS via NOAA',
  },
  // NDFD forecast temperature. Layer 12 is the 3-hour forecast and 40 the 24-hour one of the newest NWS run;
  // the 0-hour layer is empty on the server, so "now" is not offered.
  'imagery:ndfd-temp-3h': {
    tiles: [NOAA_ARCGIS('NDFD/NDFD_temp', 12)],
    tileSize: 256,
    maxzoom: 12,
    opacity: 0.7,
    attribution: 'Forecast temperature: NWS National Digital Forecast Database',
    kind: 'forecast',
  },
  'imagery:ndfd-temp-24h': {
    tiles: [NOAA_ARCGIS('NDFD/NDFD_temp', 40)],
    tileSize: 256,
    maxzoom: 12,
    opacity: 0.7,
    attribution: 'Forecast temperature: NWS National Digital Forecast Database',
    kind: 'forecast',
  },
  'imagery:smoke': {
    tiles: [NOAA_IMAGE_SERVER('air_quality/ndgd_smoke_sfc_1hr_avg_time')],
    tilesNow: (now) => [NOAA_IMAGE_SERVER('air_quality/ndgd_smoke_sfc_1hr_avg_time', hourStartMs(now))],
    tileSize: 256,
    maxzoom: 12,
    opacity: 0.75,
    attribution: 'Smoke forecast model: NOAA / NWS air quality guidance',
    kind: 'model',
  },
  'imagery:pm25': {
    tiles: [NOAA_IMAGE_SERVER('air_quality/ndgd_apm25_hr01')],
    tilesNow: (now) => [NOAA_IMAGE_SERVER('air_quality/ndgd_apm25_hr01', hourStartMs(now))],
    tileSize: 256,
    maxzoom: 12,
    opacity: 0.6,
    attribution: 'PM2.5 forecast model: NOAA / NWS air quality guidance',
    kind: 'model',
  },
  'imagery:ozone': {
    tiles: [NOAA_IMAGE_SERVER('air_quality/ndgd_ozone_1hr_avg_time')],
    tilesNow: (now) => [NOAA_IMAGE_SERVER('air_quality/ndgd_ozone_1hr_avg_time', hourStartMs(now))],
    tileSize: 256,
    maxzoom: 12,
    opacity: 0.6,
    attribution: 'Ozone forecast model: NOAA / NWS air quality guidance',
    kind: 'model',
  },
};

export function weatherRasterTiles(id: string | null): WeatherRasterTiles | null {
  if (!id) return null;
  return WEATHER_RASTER_TILES[id as WeatherBackgroundId] ?? null;
}
