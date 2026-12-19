export const CATALOG_BLOB_KEYS = {
  mountainWeatherPlaces: 'mountain_weather_places',
  challengeLists: 'challenge_lists',
  challengeGroups: 'challenge_groups',
  stationDirectory: 'station_directory',
  stationLocations: 'station_locations',
  stationLocationNone: 'station_location_none',
  peakPlacePairs: 'peak_place_pairs',
} as const;

export type CatalogBlobKey = (typeof CATALOG_BLOB_KEYS)[keyof typeof CATALOG_BLOB_KEYS];