'use client';

import { type ReactNode } from 'react';
import { HubPage } from '@/components/hub/Page';
import { ConditionsCategorySwitcher } from '@/components/conditions/ConditionsCategorySwitcher';
import type { FreshwaterCategoryView } from '@/lib/conditions/category-view';
import {
  freshwaterHref,
  type FreshwaterStateFilter,
  type FreshwaterTab,
} from '@/lib/fishing/freshwater-states';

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
      {view === 'spots' ? spotsPanel : null}
      {view === 'gauges' ? gaugesPanel : null}
      {view === 'map' ? mapPanel : null}
    </HubPage>
  );
}