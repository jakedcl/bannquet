import { COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog'
import { milesBetween, placeFromCatalog, type SaltwaterPlace } from '@/lib/fishing/saltwater-place'

export type ShoreSpot = {
  slug: string
  name: string
  waterId: string
  lat: number
  lon: number
  access: string
}

/** Four distinct Staten Island shore hubs (one per major water body). */
export const SHORE_SPOTS: ShoreSpot[] = [
  { slug: 'great-kills', name: 'Great Kills Park', waterId: 'lower-bay', lat: 40.5436508, lon: -74.1261469, access: 'NPS Gateway. Harbor and beach on Lower New York Bay.' },
  { slug: 'fort-wadsworth', name: 'Fort Wadsworth', waterId: 'lower-bay', lat: 40.6089933, lon: -74.0626409, access: 'NPS Gateway at the Narrows.' },
  { slug: 'conference-house', name: 'Conference House Park', waterId: 'raritan-west', lat: 40.5015451, lon: -74.2518302, access: 'NYC Parks shoreline at Tottenville.' },
  { slug: 'st-george', name: 'St. George Esplanade', waterId: 'upper-bay', lat: 40.647715, lon: -74.0817455, access: 'NYC Parks esplanade on the Upper Bay.' },
]

/** Retired Staten Island slugs permanently redirect to the nearest kept spot. */
export const STATEN_ISLAND_SHORE_REDIRECTS: Record<string, string> = {
  'south-beach': 'great-kills',
  'midland-beach': 'great-kills',
  'new-dorp': 'great-kills',
  'cedar-grove': 'great-kills',
  'wolfes-pond': 'conference-house',
  'lemon-creek': 'conference-house',
  'mount-loretto': 'conference-house',
  'alice-austen': 'st-george',
  'faber-park': 'fort-wadsworth',
}

export function shoreSpot(slug: string): ShoreSpot | null {
  return SHORE_SPOTS.find((spot) => spot.slug === slug) ?? null
}

export function nearestTideStation(spot: ShoreSpot): SaltwaterPlace {
  const nearest = [...COOPS_NE_TIDE_CATALOG].sort(
    (a, b) => milesBetween(spot.lat, spot.lon, a) - milesBetween(spot.lat, spot.lon, b),
  )[0]
  return placeFromCatalog(nearest.id) ?? placeFromCatalog('8519436')!
}