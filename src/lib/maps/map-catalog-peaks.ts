import placesJson from '../../../config/mountain-weather/places.json';
import type { FeatureCollection, Point } from 'geojson';

/** Catalog summits and trailheads for the Hybrid peak label layer. */
export function catalogPeaksGeoJson(): FeatureCollection<Point> {
  const features: FeatureCollection<Point>['features'] = [];
  for (const state of placesJson.states) {
    for (const section of state.sections) {
      for (const place of section.places) {
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [place.lon, place.lat] },
          properties: { name: place.name, elevFt: place.elevationFt },
        });
      }
    }
  }
  return { type: 'FeatureCollection', features };
}