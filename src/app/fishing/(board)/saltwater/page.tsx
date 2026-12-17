import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SaltwaterBoard } from '@/components/fishing/SaltwaterBoard';
import { Card } from '@/components/hub/Card';
import { chipClass } from '@/components/hub/Button';
import { HubPage } from '@/components/hub/Page';
import { ConditionsIndexSwitcher } from '@/components/conditions/ConditionsIndexSwitcher';
import PageWrapper from '@/components/ui/PageWrapper';
import { stationFromParam, stationQueryParam } from '@/lib/fishing/saltwater-place';
import { readSaltwaterState, SALTWATER_STATE_FILTERS, saltwaterHref } from '@/lib/fishing/saltwater-rows';
import { browseMapHref } from '@/lib/maps/browse-map-link';

export const metadata = { title: 'Saltwater fishing' };

export const dynamic = 'force-dynamic';

function browseView(raw: string | undefined): 'list' | 'map' {
  return raw === 'map' ? 'map' : 'list';
}

export default async function SaltwaterPage({
  searchParams,
}: {
  searchParams: Promise<{ station?: string; state?: string; view?: string }>;
}) {
  const query = await searchParams;
  // Old links: ?station= opened the Great Kills style dashboard. It is the station page now.
  const station = stationFromParam(query.station);
  if (station) redirect(`/fishing/saltwater/station/${encodeURIComponent(stationQueryParam(station))}`);
  const state = readSaltwaterState(query.state);
  const listHref = saltwaterHref(state);
  if (browseView(query.view) === 'map') redirect(browseMapHref('fishing'));

  return (
    <PageWrapper>
      <HubPage
        title="Saltwater"
        eyebrow="Fishing"
        width="6xl"
        trailing={(
          <ConditionsIndexSwitcher
            label="Saltwater"
            value="list"
            className="w-full sm:w-auto"
            listHref={listHref}
            mapHref={`${listHref}${listHref.includes('?') ? '&' : '?'}view=map`}
          />
        )}
      >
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
      </HubPage>
    </PageWrapper>
  );
}
