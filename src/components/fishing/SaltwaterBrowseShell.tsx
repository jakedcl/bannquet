'use client';

import { type ReactNode } from 'react';
import { Card } from '@/components/hub/Card';
import { HubPage } from '@/components/hub/Page';
import { ConditionsCategorySwitcher } from '@/components/conditions/ConditionsCategorySwitcher';
import type { SaltwaterCategoryView } from '@/lib/conditions/category-view';
import { saltwaterHref, type SaltwaterStateFilter } from '@/lib/fishing/saltwater-rows';

export function SaltwaterBrowseShell({
  view,
  state,
  spotsPanel,
  tidesPanel,
  mapPanel,
}: {
  view: SaltwaterCategoryView;
  state: SaltwaterStateFilter;
  spotsPanel: ReactNode;
  tidesPanel: ReactNode;
  mapPanel: ReactNode;
}) {
  const switcherItems = [
    { id: 'spots', label: 'Spots', href: saltwaterHref(state, 'spots'), icon: 'list' as const },
    { id: 'tides', label: 'Tide Stations', href: saltwaterHref(state, 'tides'), icon: 'tide' as const },
    { id: 'map', label: 'Map', href: saltwaterHref(state, 'map'), icon: 'map' as const },
  ];

  return (
    <HubPage
      title="Saltwater"
      eyebrow="Fishing"
      width="6xl"
      heroLayout="split"
      trailing={(
        <ConditionsCategorySwitcher
          label="Saltwater"
          value={view}
          className="w-full min-w-0 max-w-full sm:w-auto"
          items={switcherItems}
        />
      )}
    >
      {view === 'spots' ? (
        <Card title="Fishing spots">
          <p className="mb-3 text-sm text-ink-2">
            Places you can fish from. Open one for its tides, water temperature, wind and marine forecast, each labeled with
            the station it comes from and how far away it is. Predicted is a NOAA tide prediction, Measured is a live
            instrument, Forecast is the National Weather Service, Curated is hand-checked with the date.
          </p>
          {spotsPanel}
        </Card>
      ) : null}
      {view === 'tides' ? tidesPanel : null}
      {view === 'map' ? mapPanel : null}
    </HubPage>
  );
}