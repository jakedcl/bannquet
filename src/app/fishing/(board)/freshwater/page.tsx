import Link from 'next/link';
import { FreshwaterBoardLoader } from '@/components/fishing/FreshwaterBoardLoader';
import PageWrapper from '@/components/ui/PageWrapper';
import {
  FRESHWATER_STATE_FILTERS,
  freshwaterHref,
  readFreshwaterState,
  readFreshwaterTab,
  type FreshwaterStateFilter,
  type FreshwaterTab,
} from '@/lib/fishing/freshwater-states';
import { chipClass } from '@/components/hub/Button';
import { HubPage } from '@/components/hub/Page';
import { ViewOnMapLink } from '@/components/map/ViewOnMapLink';

export const metadata = { title: 'Freshwater fishing' };

export const dynamic = 'force-dynamic';

const TABS: { id: FreshwaterTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'rivers', label: 'Rivers' },
  { id: 'lakes', label: 'Lakes & ponds' },
  { id: 'stocking', label: 'Stocking' },
];

function pillClass(on: boolean): string {
  return chipClass(on, 'min-h-10');
}

export default async function FreshwaterPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; tab?: string }>;
}) {
  const query = await searchParams;
  const state = readFreshwaterState(query.state);
  const tab = readFreshwaterTab(query.tab);

  return (
    <PageWrapper>
      <HubPage title="Freshwater" eyebrow="Fishing" width="6xl" trailing={<ViewOnMapLink mapId="fishing" />}>
        <section className="space-y-3" aria-label="State and water type">
          <p className="sr-only">State and water type filters</p>
          <div className="flex gap-2 max-md:flex-nowrap max-md:overflow-x-auto md:flex-wrap" role="group" aria-label="State">
            {FRESHWATER_STATE_FILTERS.map((item) => (
              <Link key={item.code} href={freshwaterHref(item.code, tab)} aria-current={item.code === state ? 'page' : undefined} className={pillClass(item.code === state)}>
                {item.label}
              </Link>
            ))}
          </div>
          <div className="flex gap-2 max-md:flex-nowrap max-md:overflow-x-auto md:flex-wrap" role="group" aria-label="Water type">
            {TABS.map((item) => (
              <Link key={item.id} href={freshwaterHref(state, item.id)} aria-current={item.id === tab ? 'page' : undefined} className={pillClass(item.id === tab)}>
                {item.label}
              </Link>
            ))}
          </div>
        </section>
        <FreshwaterBoardLoader key={`${state}-${tab}`} state={state} tab={tab} />
      </HubPage>
    </PageWrapper>
  );
}