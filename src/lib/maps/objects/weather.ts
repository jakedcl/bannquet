import geometryJson from '../../../../config/mountain-weather/avalanche-map-layer-geometry.json';
import { findMountainPlaceFromFiles } from '@/lib/mountain-weather/places-from-files';
import { buildStationDirectoryFromConfigs } from '@/lib/mountain-weather/station-directory-build';
import { stationLocationFromFiles } from '@/lib/mountain-weather/place-stations-from-files';
import { loadPeaksGeoJson } from '@/lib/maps/static-map-features';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import avgPointsJson from '../../../../config/mountain-weather/avalanche-avg-points.json';
import type { StationEntry } from '@/lib/mountain-weather/station-directory';
import { webcams, type WebcamDef } from '@/lib/mountain-weather/webcam-registry';
import { webcamPagePath } from '@/lib/mountain-weather/webcam-links';
import type { AvalancheCenterId } from '@/lib/mountain-weather/avalanche-types';
import type { MapObject, MapObjectGeometry } from './types';

export type WeatherLegendLayerId =
  | 'places'
  | 'forecast'
  | 'stations'
  | 'station:summit'
  | 'station:mountainside'
  | 'station:road'
  | 'station:airport'
  | 'station:weather'
  | 'station:observer'
  | 'webcams'
  | 'snow'
  | 'avalanche'
  | 'avg-guidance'
  | 'alerts'
  | 'lsr-snow'
  | 'air-quality'
  | 'observations';

function pointGeometry(lng: number, lat: number): MapObjectGeometry {
  return { kind: 'point', lng, lat };
}

function stationLegendId(entry: StationEntry): WeatherLegendLayerId {
  if (entry.source === 'OBSERVER') return 'station:observer';
  if (entry.tag === 'Summit') return 'station:summit';
  if (entry.tag === 'Mountainside') return 'station:mountainside';
  if (entry.tag === 'Road') return 'station:road';
  if (entry.tag === 'Airport') return 'station:airport';
  return 'station:weather';
}

function isSnowTableStation(entry: StationEntry): boolean {
  return (
    entry.snowDepthOnly === true
    || entry.source === 'NOHRSC'
    || entry.source === 'COCORAHS'
    || entry.source === 'NRCS'
    || entry.source === 'NWS_HYD'
  );
}

function lonLatRings(geometry: { type: string; coordinates: unknown }): [number, number][][] {
  if (geometry.type === 'Polygon') {
    const rings = geometry.coordinates as [number, number][][];
    return rings.map((ring) => ring.map(([lng, lat]) => [lng, lat] as [number, number]));
  }
  if (geometry.type === 'MultiPolygon') {
    const polys = geometry.coordinates as [number, number][][][];
    const first = polys[0]?.[0];
    return first ? [first.map(([lng, lat]) => [lng, lat] as [number, number])] : [];
  }
  return [];
}

function placeObjects(): MapObject[] {
  return loadPeaksGeoJson().features.map((feature) => {
    const props = feature.properties;
    const [lng, lat] = feature.geometry.coordinates;
    const catalog = findMountainPlaceFromFiles(props.id);
    return {
      id: props.id,
      type: 'weather-place',
      name: props.name,
      locationKind: 'point',
      geometry: pointGeometry(lng, lat),
      parentPlaceId: props.hasForecast ? props.id : null,
      source: 'places',
      link: props.href,
      status: catalog?.isBase ? 'Base' : props.hasForecast ? 'Summit' : 'Peak',
      linkOnly: false,
      updatedAt: null,
    };
  });
}

function stationObjects(): MapObject[] {
  const objects: MapObject[] = [];
  for (const entry of buildStationDirectoryFromConfigs()) {
    const loc = stationLocationFromFiles(entry.id);
  const link = `/weather/stations/${encodeURIComponent(entry.id)}`;
    if (!loc) {
      objects.push({
        id: entry.id,
        type: 'weather-station',
        name: entry.name,
        locationKind: 'none',
        geometry: { kind: 'none' },
        parentPlaceId: null,
        source: entry.source,
        link,
        status: stationLegendId(entry),
        linkOnly: false,
        updatedAt: null,
      });
      continue;
    }
    objects.push({
      id: entry.id,
      type: 'weather-station',
      name: entry.name,
      locationKind: 'point',
      geometry: pointGeometry(loc.lon, loc.lat),
      parentPlaceId: null,
      source: entry.source,
      link,
      status: stationLegendId(entry),
      linkOnly: false,
      updatedAt: null,
    });
    if (isSnowTableStation(entry)) {
      objects.push({
        id: `snow:${entry.id}`,
        type: 'weather-snow',
        name: entry.name,
        locationKind: 'point',
        geometry: pointGeometry(loc.lon, loc.lat),
        parentPlaceId: null,
        source: entry.source,
        link,
        status: entry.tag,
        linkOnly: false,
        updatedAt: null,
      });
    }
  }
  return objects;
}

function webcamPositionFromConfig(webcam: WebcamDef) {
  if (webcam.lat != null && webcam.lon != null) {
    return { lat: webcam.lat, lon: webcam.lon };
  }
  for (const stationId of webcam.stationIds) {
    const loc = stationLocationFromFiles(stationId);
    if (loc) return { lat: loc.lat, lon: loc.lon };
  }
  return null;
}

function webcamObjects(): MapObject[] {
  return webcams().map((webcam: WebcamDef) => {
    const link = webcamPagePath(webcam.id);
    const pos = webcamPositionFromConfig(webcam);
    if (!pos) {
      return {
        id: webcam.id,
        type: 'weather-webcam',
        name: webcam.name,
        locationKind: 'none',
        geometry: { kind: 'none' },
        parentPlaceId: null,
        source: webcam.operator,
        link,
        status: webcam.kind,
        linkOnly: webcam.terms === 'link-only',
        updatedAt: null,
      };
    }
    return {
      id: webcam.id,
      type: 'weather-webcam',
      name: webcam.name,
      locationKind: 'point',
      geometry: pointGeometry(pos.lon, pos.lat),
      parentPlaceId: null,
      source: webcam.operator,
      link,
      status: webcam.kind,
      linkOnly: false,
      updatedAt: null,
    };
  });
}

function avalancheObjects(): MapObject[] {
  const geom = geometryJson as {
    centers: Record<
      AvalancheCenterId,
      { productId: number; properties: { name: string }; geometry: { type: string; coordinates: unknown } }
    >;
  };
  return (Object.keys(geom.centers) as AvalancheCenterId[]).map((centerId) => {
    const entry = geom.centers[centerId];
    const rings = lonLatRings(entry.geometry);
    return {
      id: centerId,
      type: 'weather-avalanche',
      name: entry.properties.name,
      locationKind: rings.length > 0 && rings[0].length >= 3 ? 'polygon' : 'none',
      geometry:
        rings.length > 0 && rings[0].length >= 3
          ? { kind: 'polygon', coordinates: rings }
          : { kind: 'none' },
      parentPlaceId: null,
      source: centerId,
      link: '/weather/snow/avalanche',
      status: 'avalanche',
      linkOnly: false,
      updatedAt: null,
    };
  });
}

function avgPointObjects(): MapObject[] {
  const file = avgPointsJson as {
    points: Array<{
      slug: string;
      title: string;
      office: string;
      examplePlaceId: string | null;
      elevationNote: string | null;
    }>;
  };
  return file.points.map((point) => {
    const place = point.examplePlaceId ? findMountainPlaceFromFiles(point.examplePlaceId) : null;
    const link = place
      ? mountainWeatherPath(place.state, place.sectionId, place.id)
      : `/weather/snow/avalanche/${encodeURIComponent(point.slug)}`;
    if (!place) {
      return {
        id: point.slug,
        type: 'weather-avg',
        name: point.title,
        locationKind: 'none' as const,
        geometry: { kind: 'none' as const },
        parentPlaceId: point.examplePlaceId,
        source: `NWS ${point.office} AVG`,
        link,
        status: 'avg-guidance',
        linkOnly: false,
        updatedAt: null,
      };
    }
    return {
      id: point.slug,
      type: 'weather-avg',
      name: point.title,
      locationKind: 'point' as const,
      geometry: pointGeometry(place.lng, place.lat),
      parentPlaceId: place.id,
      source: `NWS ${point.office} AVG`,
      link,
      status: 'avg-guidance',
      linkOnly: false,
      updatedAt: null,
    };
  });
}

/** Static weather map objects from config (no network). */
export function weatherMapObjectsFromConfig(): MapObject[] {
  return [...placeObjects(), ...stationObjects(), ...webcamObjects(), ...avalancheObjects(), ...avgPointObjects()];
}

export function weatherLegendIdForObject(object: MapObject): WeatherLegendLayerId | null {
  switch (object.type) {
    case 'weather-place':
      return 'places';
    case 'weather-station':
      return object.status as WeatherLegendLayerId;
    case 'weather-snow':
      return 'snow';
    case 'weather-webcam':
      return 'webcams';
    case 'weather-avalanche':
      return 'avalanche';
    case 'weather-avg':
      return 'avg-guidance';
    case 'weather-forecast':
      return 'forecast';
    case 'weather-observation':
      return 'observations';
    case 'weather-alert':
      return 'alerts';
    case 'weather-lsr':
      return 'lsr-snow';
    case 'weather-aqi':
      return 'air-quality';
    default:
      return null;
  }
}