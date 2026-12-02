import Link from 'next/link';
import { MapHubFind } from '@/components/map/MapHubFind';
import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import { Card } from '@/components/hub/Card';
import { loadMapHubSearchIndex } from '@/lib/maps/map-hub-search-index';
import { MAP_TYPES } from '@/lib/maps/map-types';

export const metadata = { title: 'Map' };

export const dynamic = 'force-dynamic';

export default async function MapHubPage() {
  const searchItems = await loadMapHubSearchIndex();
  return (
    <PageWrapper className="hub">
      <PageHero
        title="Map"
        subtitle="Pick a map — community posts and tracks, live weather, fishing layers, or backcountry trails."
      />
      <MapHubFind items={searchItems} />
      <div className="mx-auto grid max-w-3xl gap-4 px-4 pb-12 pt-4 sm:grid-cols-2">
        {MAP_TYPES.map((type) => (
          <Link key={type.id} href={type.href} className="block no-underline">
            <Card title={type.label} className="h-full transition-shadow hover:shadow-md">
              <p className="text-meta text-ink-2">{type.blurb}</p>
              <p className="mt-3 text-caption font-bold text-ink">Open map ›</p>
            </Card>
          </Link>
        ))}
      </div>
    </PageWrapper>
  );
}