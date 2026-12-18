'use client';

import type { ReactNode } from 'react';
import { HubPage } from '@/components/hub/Page';
import { ConditionsCategorySwitcher } from '@/components/conditions/ConditionsCategorySwitcher';
import type { StationsDisplayMode } from '@/lib/mountain-weather/stations-display';
import { stationsPageHref } from '@/lib/mountain-weather/stations-display';
import type { StationsView } from '@/lib/mountain-weather/water-stations';

export function StationsBrowseShell({
  stationsView,
  display,
  kindSwitcher,
  listPanel,
  mapPanel,
  cardsPanel,
}: {
  stationsView: StationsView;
  display: StationsDisplayMode;
  kindSwitcher: ReactNode;
  listPanel: ReactNode;
  mapPanel: ReactNode | null;
  cardsPanel: ReactNode | null;
}) {
  const layoutItems = [
    { id: 'list', label: 'List', href: stationsPageHref(stationsView, 'list'), icon: 'list' as const },
    ...(stationsView === 'cameras'
      ? [{ id: 'cards', label: 'Cards', href: stationsPageHref(stationsView, 'cards'), icon: 'grid' as const }]
      : []),
    { id: 'map', label: 'Map', href: stationsPageHref(stationsView, 'map'), icon: 'map' as const },
  ];

  const layoutValue = display === 'map' ? 'map' : display === 'cards' ? 'cards' : 'list';

  return (
    <HubPage
      title="Stations"
      width="4xl"
      heroLayout="split"
      trailing={(
        <MotionSwitcher
          stationsView={stationsView}
          layoutItems={layoutItems}
          layoutValue={layoutValue}
        />
      )}
    >
      {kindSwitcher}
      {display === 'map' ? mapPanel : display === 'cards' ? cardsPanel : listPanel}
    </HubPage>
  );
}

function MotionSwitcher({
  stationsView,
  layoutItems,
  layoutValue,
}: {
  stationsView: StationsView;
  layoutItems: Array<{ id: string; label: string; href: string; icon: 'list' | 'grid' | 'map' }>;
  layoutValue: string;
}) {
  const label = stationsView === 'cameras' ? 'Cameras' : 'Stations';
  return (
    <ConditionsCategorySwitcher
      label={label}
      value={layoutValue}
      className="w-full min-w-0 max-w-full sm:w-auto"
      items={layoutItems}
    />
  );
}