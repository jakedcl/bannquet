'use client';

import Link from 'next/link';
import { type ReactNode } from 'react';
import { HubPage } from '@/components/hub/Page';
import { chipClass } from '@/components/hub/Button';
import { ConditionsCategorySwitcher } from '@/components/conditions/ConditionsCategorySwitcher';
import type { FreshwaterCategoryView } from '@/lib/conditions/category-view';
import {
  FRESHWATER_STATE_FILTERS,
  freshwaterHref,
  type FreshwaterStateFilter,
  type FreshwaterTab,
} from '@/lib/fishing/freshwater-states';

const TABS: { id: FreshwaterTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'rivers', label: 'Rivers' },
  { id: 'lakes', label: 'Lakes & ponds' },
  { id: 'stocking', label: 'Stocking' },
];

function pillClass(on: boolean): string {
  return chipClass(on, 'min-h-10');
}

export function FreshwaterBrowseShell({
  view,
  state,
  tab,
  spotsPanel,
  gaugesPanel,
  mapPanel,
}: {
  view: FreshwaterCategoryView;
  state: FreshwaterStateFilter;
  tab: FreshwaterTab;
  spotsPanel: ReactNode;
  gaugesPanel: ReactNode;
  mapPanel: ReactNode;
}) {
  const switcherItems = [
    { id: 'spots', label: 'Spots', href: freshwaterHref(state, tab, 'spots'), icon: 'list' as const },
    { id: 'gauges', label: 'River Gauges', href: freshwaterHref(state, tab, 'gauges'), icon: 'water' as const },
    { id: 'map', label: 'Map', href: freshwaterHref(state, tab, 'map'), icon: 'map' as const },
  ];

  return (
    <HubPage
      title="Freshwater"
      eyebrow="Fishing"
      width="6xl"
      heroLayout="split"
      trailing={(
        <ConditionsCategorySwitcher
          label="Freshwater"
          value={view}
          className="w-full min-w-0 max-w-full sm:w-auto"
          items={switcherItems}
        />
      )}
    >
      {view === 'spots' ? (
        <section className="space-y-3" aria-label="State and water type">
          <p className="sr-only">State and water type filters</p>
          <div className="flex gap-2 max-md:flex-nowrap max-md:overflow-x-auto md:flex-wrap" role="group" aria-label="State">
            {FRESHWATER_STATE_FILTERS.map((item) => (
              <Link
                key={item.code}
                href={freshwaterHref(item.code, tab, 'spots')}
                aria-current={item.code === state ? 'page' : undefined}
                className={pillClass(item.code === state)}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="flex gap-2 max-md:flex-nowrap max-md:overflow-x-auto md:flex-wrap" role="group" aria-label="Water type">
            {TABS.map((item) => (
              <Link
                key={item.id}
                href={freshwaterHref(state, item.id, 'spots')}
                aria-current={item.id === tab ? 'page' : undefined}
                className={pillClass(item.id === tab)}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
      {view === 'spots' ? spotsPanel : null}
      {view === 'gauges' ? gaugesPanel : null}
      {view === 'map' ? mapPanel : null}
    </HubPage>
  );
}