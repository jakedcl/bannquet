import { redirect } from 'next/navigation';
import { SaltwaterSpotPage } from '@/components/fishing/SaltwaterSpotPage';
import { shoreSpot, STATEN_ISLAND_SHORE_REDIRECTS } from '@/lib/fishing/shore-spots';
import { flagshipBySlug, placeFromCatalog } from '@/lib/fishing/saltwater-place';

export const dynamic = 'force-dynamic';

/** Shore spots and curated NOAA hub slugs share the 4-tab saltwater place page. */
export default async function SaltwaterSlugRoute({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const slug = (await params).slug;
  const tabs = await searchParams;
  const redirectTo = STATEN_ISLAND_SHORE_REDIRECTS[slug];
  if (redirectTo) redirect(`/fishing/saltwater/${redirectTo}`);

  const shore = shoreSpot(slug);
  if (shore) {
    return (
      <SaltwaterSpotPage
        searchParams={tabs}
        spot={{
          name: shore.name,
          kindLabel: 'Shore access',
          stateLabel: 'NY',
          lat: shore.lat,
          lon: shore.lon,
          detail: shore.access,
          waterId: shore.waterId,
          sourceName: 'NYC Parks / NPS / NYS DEC (curated shore spots)',
          sourceHref: 'https://www.dec.ny.gov/things-to-do/saltwater-fishing',
          path: `/fishing/saltwater/${slug}`,
        }}
      />
    );
  }

  const legacy = flagshipBySlug(slug);
  if (legacy) {
    const place = placeFromCatalog(legacy.id);
    if (!place) redirect('/fishing/saltwater');
    return (
      <SaltwaterSpotPage
        searchParams={tabs}
        spot={{
          name: place.label,
          kindLabel: 'NOAA tide station',
          stateLabel: place.state,
          lat: place.lat,
          lon: place.lon,
          detail: place.officialName,
          waterId: null,
          sourceName: `NOAA CO-OPS station ${place.id}`,
          sourceHref: `https://tidesandcurrents.noaa.gov/stationhome.html?id=${place.id}`,
          path: `/fishing/saltwater/${slug}`,
        }}
      />
    );
  }

  redirect('/fishing/saltwater');
}