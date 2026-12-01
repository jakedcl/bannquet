import { COOPS_NE_TIDE_CATALOG, coopsStationHref, type CoopsTideStation } from '@/lib/fishing/coops-tide-catalog'
import { TIDE_STATIONS } from '@/lib/fishing/tide-stations'

export type SaltwaterTideLink = {
  label: string
  href: string
  external: boolean
}

function miles(lat: number, lon: number, station: { lat: number; lon: number }): number {
  const radius = 3958.8
  const dLat = ((station.lat - lat) * Math.PI) / 180
  const dLon = ((station.lon - lon) * Math.PI) / 180
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos((lat * Math.PI) / 180) * Math.cos((station.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2
  return 2 * radius * Math.asin(Math.sqrt(a))
}

function nearestCoops(lat: number, lon: number): CoopsTideStation {
  return [...COOPS_NE_TIDE_CATALOG].sort((a, b) => miles(lat, lon, a) - miles(lat, lon, b))[0]
}

/** Board picks use the five NY Bight CO-OPS ids; everywhere else links to NOAA. */
export function nearestTideLink(lat: number, lon: number): SaltwaterTideLink {
  const station = nearestCoops(lat, lon)
  const onBoard = TIDE_STATIONS.find((item) => item.id === station.id)
  if (onBoard) {
    return { label: onBoard.label, href: `/fishing/saltwater?station=${onBoard.slug}`, external: false }
  }
  return { label: station.name, href: coopsStationHref(station.id), external: true }
}

export function tideBoardLink(stationId: string): SaltwaterTideLink | null {
  const onBoard = TIDE_STATIONS.find((item) => item.id === stationId)
  if (onBoard) {
    return { label: onBoard.label, href: `/fishing/saltwater?station=${onBoard.slug}`, external: false }
  }
  return null
}