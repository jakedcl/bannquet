import Link from 'next/link';
import { redirect } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import { chipClass } from '@/components/hub/Button';
import { Card } from '@/components/hub/Card';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import {
  FRESHWATER_STATE_FILTERS,
  freshwaterHref,
} from '@/lib/fishing/freshwater-states';
import { resolveSaltwaterPlace, saltwaterConditionsHref } from '@/lib/fishing/tide-stations';

export const metadata = { title: 'Fishing' };

export const dynamic = 'force-dynamic';

export default async function FishingPage({
  searchParams,
}: {
  searchParams: Promise<{ site?: string; station?: string }>;
}) {
  const query = await searchParams;
  if (query.site && /^\d+$/.test(query.site)) {
    redirect(`/fishing/${query.site}`);
  }
  if (query.station) {
    redirect(saltwaterConditionsHref(resolveSaltwaterPlace(query.station)));
  }

  return (
    <PageWrapper className="hub">
      <PageHero
        photo
        title="Fishing"
        subtitle="Tides, river flows, stocking, and public access across the Northeast."
      />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <Card padded={false}>
          <ListGroup bare>
            <ListRow
              href="/fishing/freshwater"
              title="Freshwater"
              subtitle="State dashboards for rivers, lakes, stocking, access, and USGS flows"
            />
            <ListRow
              href="/fishing/saltwater"
              title="Saltwater"
              subtitle="Tide stations, water temperature, wind, marine forecast, coastal places, and eat-safe advisories"
            />
            <ListRow
              href="/fishing/guides"
              title="Guides"
              subtitle="Freshwater rivers, lakes, and stocking tables by state"
            />
            <ListRow
              href="/map/fishing"
              title="Fishing map"
              subtitle="Official access, trout waters, stocking pins, gauges, and coastal layers in one map"
            />
            <ListRow
              href="/fishing/freshwater?tab=rivers"
              title="River flows"
              subtitle="USGS mountain gauges, water temperatures, and flow verdicts"
            />
            <ListRow
              href="/fishing/freshwater?tab=stocking"
              title="Stocking"
              subtitle="Recent stocking lists and state stocking links across the Northeast"
            />
            <ListRow
              href="/sources?tab=fishing"
              title="Data sources"
              subtitle="Official agencies, tide stations, gauges, and advisory links"
            />
          </ListGroup>
        </Card>
        <Card title="Freshwater by state">
          <div className="flex flex-wrap gap-1" role="group" aria-label="State">
            {FRESHWATER_STATE_FILTERS.map((item) => (
              <Link
                key={item.code}
                href={freshwaterHref(item.code, 'all')}
                className={chipClass(false, '!min-h-8 !px-1.5 !py-0.5 !text-tag !leading-tight normal-case')}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </PageWrapper>
  );
}
