import { notFound } from 'next/navigation';
import { SaltwaterSpotPage } from '@/components/fishing/SaltwaterSpotPage';
import { shoreSpot } from '@/lib/fishing/shore-spots';

export const dynamic = 'force-dynamic';

/** The 13 Staten Island shore spots keep their own URLs; they render the same spot page as every other spot. */
export default async function ShoreSpotRoute({ params }: { params: Promise<{ slug: string }> }) {
  const spot = shoreSpot((await params).slug);
  if (!spot) notFound();
  return (
    <SaltwaterSpotPage
      spot={{
        name: spot.name,
        kindLabel: 'Shore access',
        stateLabel: 'NY',
        lat: spot.lat,
        lon: spot.lon,
        detail: spot.access,
        waterId: spot.waterId,
        sourceName: 'NYC Parks / NPS / NYS DEC (curated shore spots)',
        sourceHref: 'https://www.dec.ny.gov/things-to-do/saltwater-fishing',
      }}
    />
  );
}
