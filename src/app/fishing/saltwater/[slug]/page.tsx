import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Card } from '@/components/hub/Card';
import { FishingRows } from '@/components/fishing/FishingRows';
import { ShoreMapFrame } from '@/components/fishing/ShoreMapFrame';
import PageWrapper from '@/components/ui/PageWrapper';
import { ADVISORIES_CHECKED, ADVISORIES_SOURCE, adviceFor, waterBody } from '@/lib/fishing/advisories';
import { nearestTideStation, shoreSpot } from '@/lib/fishing/shore-spots';
import { stationQueryParam } from '@/lib/fishing/tide-stations';
import { HubPage } from '@/components/hub/Page';
import { PageMapPreview } from '@/components/map/PageMapPreview';
import { fishingPreviewPins } from '@/lib/maps/page-preview';

export const dynamic = 'force-dynamic';

export default async function ShoreSpotPage({ params }: { params: Promise<{ slug: string }> }) {
  const spot = shoreSpot((await params).slug);
  if (!spot) notFound();
  const station = nearestTideStation(spot);
  const water = waterBody(spot.waterId);
  const advice = adviceFor(spot.waterId);

  return (
    <PageWrapper leaf={spot.name}>
      <HubPage title={spot.name} eyebrow="Saltwater" subtitle={spot.access} width="3xl">
        <Card>
          <p className="text-sm">
            Tide station{' '}
            <Link href={`/fishing/saltwater?station=${stationQueryParam(station)}`} className="font-bold underline">
              {station.label}
            </Link>
          </p>
          <p className="mt-2 text-sm">
            <Link href={`/fishing/saltwater/place/shore-${spot.slug}`} className="underline">
              Same place in the coastal table
            </Link>
          </p>
          <div className="well mt-4 bg-white">
            <ShoreMapFrame lat={spot.lat} lon={spot.lon} name={spot.name} />
          </div>
        </Card>
        <PageMapPreview
          mapId="fishing"
          lat={spot.lat}
          lng={spot.lon}
          label={spot.name}
          pins={fishingPreviewPins(spot.lat, spot.lon)}
        />
        <Card title="Eat safe">
          <p className="mb-3 text-sm">{water?.name}</p>
          <FishingRows
            rows={advice.map((row) => ({
              id: row.id,
              name: row.fish,
              detail: row.general,
              extra: row.sensitive,
            }))}
            headers={{ name: 'Fish', detail: 'General', extra: 'Sensitive' }}
            empty="No advisory for this water."
          />
          <p className="mt-3 text-sm text-ink-2">
            Sensitive: people who can become pregnant, under 50, and children under 15. Do not eat crab or lobster tomalley.
            {' '}
            <a href={ADVISORIES_SOURCE} target="_blank" rel="noopener noreferrer" className="underline">
              Last checked {ADVISORIES_CHECKED}
            </a>
          </p>
        </Card>
      </HubPage>
    </PageWrapper>
  );
}