import { radarPrimarySnowCards } from '@/lib/mountain-weather/official-maps/radar-hub-layout';
import type { OfficialMapCard } from '@/lib/mountain-weather/official-maps/types';
import type { MapImageAsset, MapsSectionProps, PlaceMapsData } from '@/lib/mountain-weather/map-types';
import { NWS_RIDGE_NE_MOSAIC_DEF } from '@/lib/mountain-weather/readers/nws-ridge-radar';
import { NOHRSC_NE_INDEX_DEF } from '@/lib/mountain-weather/readers/nohrsc-northeast-images';

export type RadarLoopTile = {
  kind: 'radar-loop';
  id: string;
  title: string;
  imageUrl: string;
  pageUrl: string;
  sourcePageUrl: string;
  validLabel: string | null;
};

export type OfficialMapStripTile = {
  kind: 'official-map';
  id: string;
  title: string;
  imageUrl: string;
  card: OfficialMapCard;
};

export type NohrscDepthStripTile = {
  kind: 'nohrsc-depth';
  id: string;
  title: string;
  imageUrl: string;
  pageUrl: string;
  validLabel: string | null;
};

export type PlaceRadarSnowStripTile = RadarLoopTile | OfficialMapStripTile | NohrscDepthStripTile;

function radarTiles(data: PlaceMapsData, hasPlace: boolean): RadarLoopTile[] {
  const lead = hasPlace && data.radarSite ? data.radarSite : data.radarMosaic;
  const secondary =
    hasPlace && data.radarSite && data.radarMosaic && data.radarMosaic.id !== data.radarSite.id
      ? data.radarMosaic
      : null;
  const images = [lead, secondary].filter((img): img is MapImageAsset => Boolean(img));
  return images.map((img) => ({
    kind: 'radar-loop',
    id: img.id,
    title: img.label,
    imageUrl: img.url,
    pageUrl: img.url,
    validLabel: img.validTimeLabel,
    sourcePageUrl: NWS_RIDGE_NE_MOSAIC_DEF.url,
  }));
}

function snowDepthTile(depth: MapImageAsset): NohrscDepthStripTile {
  return {
    kind: 'nohrsc-depth',
    id: depth.id,
    title: 'Modeled snow depth · Northeast',
    imageUrl: depth.url,
    pageUrl: NOHRSC_NE_INDEX_DEF.url,
    validLabel: depth.validTimeLabel,
  };
}

/** Radar loops plus primary snowfall / depth maps for the place page horizontal strip. */
export function placeRadarSnowStripTiles(
  data: PlaceMapsData,
  place: MapsSectionProps['place'],
): PlaceRadarSnowStripTile[] {
  const hasPlace = Boolean(place);
  const loops = radarTiles(data, hasPlace);
  const snowCards = radarPrimarySnowCards(data.officialMaps);
  const official: OfficialMapStripTile[] = snowCards.map((card) => ({
    kind: 'official-map',
    id: card.product.id,
    title: card.product.title,
    imageUrl: card.resolved.imageUrl,
    card,
  }));
  const depth = data.nohrscSnowDepth ? [snowDepthTile(data.nohrscSnowDepth)] : [];
  return [...loops, ...official, ...depth];
}