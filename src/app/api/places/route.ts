import { loadPlaceHeroSelectorRows } from '@/lib/places/place-hero-selector-rows';
import { SITE_SEARCH_CACHE_CONTROL } from '@/lib/site-search';

/** GET /api/places: every curated place, for the top bar's place search (fetched when the field is first used). */
export async function GET() {
  return Response.json(
    { places: await loadPlaceHeroSelectorRows() },
    { headers: { 'Cache-Control': SITE_SEARCH_CACHE_CONTROL } },
  );
}
