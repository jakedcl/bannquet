import { webcamCatalog } from '@/lib/catalog/load-webcams.server';
import { loadChallengeListShortsByPlaceId } from '@/lib/maps/challenge-peaks-catalog.server';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { stationDirectory } from '@/lib/mountain-weather/station-directory';
import { loadStationLocationMap, stationLocation } from '@/lib/mountain-weather/station-locations';
import { webcamPagePath } from '@/lib/mountain-weather/webcam-links';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';
import type { MapObject } from './types';
import {
  avalancheObjects,
  avgPointObjects,
  placeObjects,
  pointGeometry,
  stationObjects,
} from '@/lib/maps/objects/weather';

async function webcamMapPosition(webcam: WebcamDef): Promise<{ lat: number; lon: number } | null> {
  if (webcam.lat != null && webcam.lon != null) {
    return { lat: webcam.lat, lon: webcam.lon };
  }
  for (const stationId of webcam.stationIds) {
    const loc = await stationLocation(stationId);
    if (loc) return { lat: loc.lat, lon: loc.lon };
  }
  return null;
}

async function webcamObjects(all: WebcamDef[]): Promise<MapObject[]> {
  const rows = await Promise.all(
    all.map(async (webcam): Promise<MapObject[]> => {
      const pos = await webcamMapPosition(webcam);
      if (!pos) return [];
      return [
        {
          id: webcam.id,
          type: 'weather-webcam',
          name: webcam.name,
          locationKind: 'point',
          geometry: pointGeometry(pos.lon, pos.lat),
          parentPlaceId: null,
          source: webcam.operator,
          link: webcamPagePath(webcam.id),
          status: webcam.kind,
          linkOnly: false,
          updatedAt: null,
        },
      ];
    }),
  );
  return rows.flat();
}

/** Weather map objects from catalog (places blob, station feeds/locations, webcams). */
export async function weatherMapObjectsFromConfig(): Promise<MapObject[]> {
  const [places, directory, locations, cams, challengeLists] = await Promise.all([
    allMountainPlaces(),
    stationDirectory(),
    loadStationLocationMap(),
    webcamCatalog(),
    loadChallengeListShortsByPlaceId(),
  ]);
  return [
    ...placeObjects(places).map((object) => ({
      ...object,
      challengeLists: challengeLists[object.id] ?? [],
    })),
    ...stationObjects(directory, locations),
    ...(await webcamObjects(cams)),
    ...avalancheObjects(),
    ...avgPointObjects(places),
  ];
}
