import { COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog'
import {
  milesBetween,
  placeFromCatalog,
  saltwaterConditionsHref,
  stationQueryParam,
  type SaltwaterPlace,
} from '@/lib/fishing/saltwater-place'

export type SaltwaterTideLink = {
  label: string
  href: string
  station: string
  external: boolean
}

function nearestCoops(lat: number, lon: number) {
  return [...COOPS_NE_TIDE_CATALOG].sort((a, b) => milesBetween(lat, lon, a) - milesBetween(lat, lon, b))[0]
}

function linkForPlace(place: SaltwaterPlace): SaltwaterTideLink {
  const station = stationQueryParam(place)
  return {
    label: place.label,
    href: saltwaterConditionsHref(place),
    station,
    external: false,
  }
}

export function nearestTideLink(lat: number, lon: number): SaltwaterTideLink {
  const coops = nearestCoops(lat, lon)
  const place = placeFromCatalog(coops.id)
  if (place) return linkForPlace(place)
  return {
    label: coops.name,
    href: saltwaterConditionsHref({
      id: coops.id,
      slug: null,
      label: coops.name,
      officialName: coops.name,
      lat: coops.lat,
      lon: coops.lon,
      state: coops.state,
      waterTemp: coops.waterTemp,
    }),
    station: coops.id,
    external: false,
  }
}

export function tideBoardLink(stationId: string): SaltwaterTideLink | null {
  const place = placeFromCatalog(stationId)
  if (!place) return null
  return linkForPlace(place)
}