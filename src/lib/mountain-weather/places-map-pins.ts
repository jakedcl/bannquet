import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import { formatPlaceTemp } from '@/lib/mountain-weather/hub-glance';
import type { PlaceMapPin } from '@/lib/mountain-weather/map-types';
import type { StatePlacesDirectory } from '@/lib/weather-hub';

/**
 * One pin per catalog place for the /weather/places map view. The popup repeats the
 * directory's own numbers (NWS grid "now" temperature and wind); nothing is added.
 */
export function placesMapPins(states: StatePlacesDirectory[]): PlaceMapPin[] {
  const conditions = new Map(
    states.flatMap((state) => state.sections.flatMap((section) => section.places)).map((row) => [row.href, row]),
  );
  return allMountainPlaces().map((place) => {
    const href = mountainWeatherPath(place.state, place.sectionId, place.id);
    const row = conditions.get(href);
    return {
      title: place.name,
      href,
      icon: null,
      high: null,
      low: null,
      precip: null,
      wind: row?.wind?.trim() || null,
      windowLabel: '',
      phrase: row && row.tempF != null ? `Now ${formatPlaceTemp(row.tempF)}` : 'No current reading',
      alert: null,
      placeId: place.id,
      lat: place.lat,
      lng: place.lng,
    };
  });
}
