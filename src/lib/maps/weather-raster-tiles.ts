import type { WeatherBackgroundId } from './objects/weather-controls';

/**
 * Background pictures the weather map can draw as a tile layer. All are free public services and are credited
 * on /sources. A picture not listed here (chance of snow, snow on the ground, river forecast snow maps) is only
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
};

const NOWCOAST_WMS = (workspace: string, layer: string) =>
  `https://nowcoast.noaa.gov/geoserver/${workspace}/wms?service=WMS&version=1.3.0&request=GetMap&layers=${layer}` +
  '&styles=&format=image/png&transparent=true&crs=EPSG:3857&width=256&height=256&bbox={bbox-epsg-3857}';

export const WEATHER_RASTER_TILES: Partial<Record<WeatherBackgroundId, WeatherRasterTiles>> = {
  'imagery:radar': {
    tiles: [NOWCOAST_WMS('weather_radar', 'base_reflectivity_mosaic')],
    tileSize: 256,
    maxzoom: 12,
    opacity: 0.7,
    attribution: 'Radar: NOAA / NWS nowCOAST',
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
