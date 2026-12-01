/** Representative WGS84 point for dashboard rows that must carry a location. */

function meanCoord(coords: number[][]): { lat: number; lon: number } | null {
  if (coords.length === 0) return null
  let lon = 0
  let lat = 0
  for (const pair of coords) {
    if (pair.length < 2) continue
    lon += pair[0] ?? 0
    lat += pair[1] ?? 0
  }
  return { lat: lat / coords.length, lon: lon / coords.length }
}

function ringCenter(ring: number[][]): { lat: number; lon: number } | null {
  return meanCoord(ring)
}

export function locationFromGeometry(geometry: GeoJSON.Geometry | null | undefined): { lat: number; lon: number } | null {
  if (!geometry) return null
  switch (geometry.type) {
    case 'Point':
      return { lat: geometry.coordinates[1], lon: geometry.coordinates[0] }
    case 'MultiPoint': {
      const first = geometry.coordinates[0]
      return first && first.length >= 2 ? { lat: first[1], lon: first[0] } : null
    }
    case 'LineString':
      return meanCoord(geometry.coordinates)
    case 'MultiLineString': {
      const lines = geometry.coordinates.flat()
      return meanCoord(lines)
    }
    case 'Polygon':
      return ringCenter(geometry.coordinates[0] ?? [])
    case 'MultiPolygon': {
      const rings = geometry.coordinates.flatMap((poly) => poly[0] ?? [])
      return meanCoord(rings)
    }
    default:
      return null
  }
}