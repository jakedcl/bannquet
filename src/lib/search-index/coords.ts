/** Parse `lat` / `lng` (or `lon`) from a site map link. */
export function coordsFromMapHref(mapHref: string | null | undefined): { lat: number; lon: number } | undefined {
  if (!mapHref?.includes('lat=')) return undefined;
  try {
    const url = new URL(mapHref, 'https://www.bannquet.com');
    const lat = Number(url.searchParams.get('lat'));
    const lng = Number(url.searchParams.get('lng') ?? url.searchParams.get('lon'));
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
    return { lat, lon: lng };
  } catch {
    return undefined;
  }
}