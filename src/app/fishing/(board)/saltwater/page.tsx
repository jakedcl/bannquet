import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SaltwaterBoard } from '@/components/fishing/SaltwaterBoard';
import { Card } from '@/components/hub/Card';
import { chipClass } from '@/components/hub/Button';
import { HubPage } from '@/components/hub/Page';
import PageWrapper from '@/components/ui/PageWrapper';
import { COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog';
import { stationFromParam, stationQueryParam } from '@/lib/fishing/saltwater-place';
import { readSaltwaterState, SALTWATER_STATE_FILTERS, saltwaterHref } from '@/lib/fishing/saltwater-rows';

export const metadata = { title: 'Saltwater fishing' };

export const dynamic = 'force-dynamic';

const WITH_GAUGE = COOPS_NE_TIDE_CATALOG.filter((station) => station.live?.includes('water_level')).length;

export default async function SaltwaterPage({
  searchParams,
}: {
  searchParams: Promise<{ station?: string; state?: string }>;
}) {
  const query = await searchParams;
  // Old links: ?station= opened the Great Kills style dashboard. It is the station page now.
  const station = stationFromParam(query.station);
  if (station) redirect(`/fishing/saltwater/station/${encodeURIComponent(stationQueryParam(station))}`);
  const state = readSaltwaterState(query.state);

  return (
    <PageWrapper>
      <HubPage title="Saltwater" eyebrow="Fishing" width="6xl">
        <Card title="Fishing spots">
          <p className="mb-3 text-sm text-ink-2">
            Places you can fish from. Open one for its tides, water temperature, wind and marine forecast, each labeled with
            the station it comes from and how far away it is. Predicted is a NOAA tide prediction, Measured is a live
            instrument, Forecast is the National Weather Service, Curated is hand-checked with the date.
          </p>
          <div className="mb-4 flex gap-2 max-md:flex-nowrap max-md:overflow-x-auto md:flex-wrap" role="group" aria-label="State">
            {SALTWATER_STATE_FILTERS.map((item) => (
              <Link
                key={item.code}
                href={saltwaterHref(item.code)}
                aria-current={item.code === state ? 'page' : undefined}
                className={chipClass(item.code === state)}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <SaltwaterBoard key={state} state={state} />
        </Card>

        <Card title="All tide stations">
          <p className="text-sm text-ink-2">
            Every NOAA tide station and its predicted tide table is in{' '}
            <Link href="/weather/forecast?view=tides" className="font-bold underline">
              Forecasts, Tides
            </Link>
            . The {WITH_GAUGE} with a live gauge are also in{' '}
            <Link href="/weather/stations?kind=tides" className="font-bold underline">
              Stations
            </Link>
            .
          </p>
        </Card>
      </HubPage>
    </PageWrapper>
  );
}
