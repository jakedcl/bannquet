import { COOPS_NE_TIDE_CATALOG, type CoopsTideStation } from '@/lib/fishing/coops-tide-catalog'
import {
  milesBetween,
  placeFromStation,
  saltwaterConditionsHref,
  SALTWATER_NEAR_MI,
  stationQueryParam,
  type SaltwaterPlace,
} from '@/lib/fishing/saltwater-place'

export type SaltwaterTideLink = {
  label: string
  href: string
  station: string
  external: boolean
  /** Straight-line miles from the spot to the station, to one decimal. */
  miles: number
}

/** The nearest water-temperature sensor to a spot: its station page, with distance. */
export type SaltwaterSensorLink = {
  label: string
  href: string
  station: string
  miles: number
}

function tenth(miles: number): number {
  return Math.round(miles * 10) / 10
}

function nearestOf(
  lat: number,
  lon: number,
  stations: readonly CoopsTideStation[],
): { station: CoopsTideStation; miles: number } | null {
  let best: { station: CoopsTideStation; miles: number } | null = null
  for (const station of stations) {
    const miles = milesBetween(lat, lon, station)
    if (!best || miles < best.miles) best = { station, miles }
  }
  return best
}

function linkForPlace(place: SaltwaterPlace, miles: number): SaltwaterTideLink {
  return {
    label: place.label,
    href: saltwaterConditionsHref(place),
    station: stationQueryParam(place),
    external: false,
    miles: tenth(miles),
  }
}

function placeForStation(coops: CoopsTideStation): SaltwaterPlace {
  return placeFromStation(coops)
}

/** The nearest tide station, however far. Use `nearestTideWithin` for display. */
export function nearestTideLink(lat: number, lon: number): SaltwaterTideLink {
  return nearestTideLinkFrom(COOPS_NE_TIDE_CATALOG, lat, lon)
}

export function nearestTideLinkFrom(
  stations: readonly CoopsTideStation[],
  lat: number,
  lon: number,
): SaltwaterTideLink {
  const found = nearestOf(lat, lon, stations)!
  return linkForPlace(placeForStation(found.station), found.miles)
}

/** The nearest tide station, or null past the cutoff. */
export function nearestTideWithin(lat: number, lon: number, cutoffMi = SALTWATER_NEAR_MI): SaltwaterTideLink | null {
  return nearestTideWithinFrom(COOPS_NE_TIDE_CATALOG, lat, lon, cutoffMi)
}

export function nearestTideWithinFrom(
  stations: readonly CoopsTideStation[],
  lat: number,
  lon: number,
  cutoffMi = SALTWATER_NEAR_MI,
): SaltwaterTideLink | null {
  const link = nearestTideLinkFrom(stations, lat, lon)
  return link.miles <= cutoffMi ? link : null
}

/** The nearest station with a live water-temperature sensor, or null past the cutoff. */
export function nearestSensorWithin(lat: number, lon: number, cutoffMi = SALTWATER_NEAR_MI): SaltwaterSensorLink | null {
  return nearestSensorWithinFrom(COOPS_NE_TIDE_CATALOG, lat, lon, cutoffMi)
}

export function nearestSensorWithinFrom(
  stations: readonly CoopsTideStation[],
  lat: number,
  lon: number,
  cutoffMi = SALTWATER_NEAR_MI,
): SaltwaterSensorLink | null {
  const found = nearestOf(lat, lon, stations.filter((station) => station.waterTemp))
  if (!found || found.miles > cutoffMi) return null
  const place = placeForStation(found.station)
  return {
    label: place.label,
    href: saltwaterConditionsHref(place),
    station: stationQueryParam(place),
    miles: tenth(found.miles),
  }
}

/** A borrowed reading is shown only when its sensor is within the cutoff (null miles means under half a mile). */
export function readingWithinCutoff<T extends { milesAway: number | null }>(
  reading: T | null,
  cutoffMi = SALTWATER_NEAR_MI,
): T | null {
  if (!reading) return null
  return reading.milesAway == null || reading.milesAway <= cutoffMi ? reading : null
}

export function tideBoardLink(stationId: string): SaltwaterTideLink | null {
  return tideBoardLinkFrom(COOPS_NE_TIDE_CATALOG, stationId)
}

export function tideBoardLinkFrom(
  stations: readonly CoopsTideStation[],
  stationId: string,
): SaltwaterTideLink | null {
  const station = stations.find((row) => row.id === stationId)
  if (!station) return null
  return linkForPlace(placeFromStation(station), 0)
}
