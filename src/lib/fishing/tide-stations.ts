/**
 * CO-OPS tide places for the saltwater board. Resolution and catalog live in
 * `saltwater-place.ts`; this module re-exports the names older code expects.
 */
export {
  DEFAULT_PLACE_ID,
  DEFAULT_TIDE_STATION,
  HILO_ONLY_STATIONS,
  POPULAR_STATION_IDS,
  TIDE_STATIONS,
  milesBetween,
  nearestSensor,
  placeFromCatalog,
  resolveSaltwaterPlace,
  saltwaterConditionsHref,
  stationIndexRows,
  stationQueryParam,
  tideStation,
  type SaltwaterPlace,
  type SensorStation,
  type StationIndexRow,
  type TideStation,
} from '@/lib/fishing/saltwater-place';