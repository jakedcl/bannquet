import { redirect } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import { Card } from '@/components/hub/Card';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { RiversNowPanel } from '@/components/home/RiversNow';
import { saltwaterConditionsHref, stationFromParam } from '@/lib/fishing/saltwater-place';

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
  const station = stationFromParam(query.station);
  if (station) redirect(saltwaterConditionsHref(station));

  return (
    <PageWrapper className="hub">
      <PageHero
        photo
        title="Fishing"
        subtitle="Can I fish today? Rivers and the coast first, everything else below."
      />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <RiversNowPanel href="/fishing/freshwater" />
        <Card title="Where to fish" padded={false}>
          <ListGroup bare>
            <ListRow
              href="/fishing/freshwater"
              title="Rivers and lakes"
              subtitle="State dashboards for rivers, lakes, stocking, access, and USGS flows"
            />
            <ListRow
              href="/fishing/saltwater"
              title="Coast"
              subtitle="Fishing spots with tides, water temperature, wind, marine forecast, NY regs and eat-safe advice, plus every NOAA tide station"
            />
          </ListGroup>
        </Card>
        <Card title="More fishing" padded={false}>
          <ListGroup bare>
            <ListRow
              href="/map/fishing"
              title="Fishing map"
              subtitle="Official access, trout waters, stocking pins, gauges, and coastal layers"
            />
            <ListRow
              href="/weather/stations?kind=rivers"
              title="River and tide stations"
              subtitle="Every USGS river gauge and NOAA tide station"
            />
            <ListRow
              href="/weather/alerts?where=water"
              title="Water alerts"
              subtitle="Marine, coastal and flood alerts, and fish consumption advisories"
            />
          </ListGroup>
        </Card>
      </div>
    </PageWrapper>
  );
}
