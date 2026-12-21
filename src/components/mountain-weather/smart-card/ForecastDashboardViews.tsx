'use client';

import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { InCardPills } from '@/components/mountain-weather/smart-card/InCardPills';

export type ForecastDashboardViewId = '6day' | '48hr' | 'summit';

export function ForecastDashboardViews({
  showSummit,
  sixDay,
  fortyEight,
  summit,
  writtenSevenDay,
  footer,
}: {
  showSummit: boolean;
  sixDay: ReactNode;
  fortyEight: ReactNode;
  summit: ReactNode;
  writtenSevenDay: ReactNode;
  footer: ReactNode;
}) {
  const views = useMemo(() => {
    const items: { id: ForecastDashboardViewId; label: string }[] = [
      { id: '6day', label: '6-Day' },
      { id: '48hr', label: '48hr' },
    ];
    if (showSummit) items.push({ id: 'summit', label: 'Summit' });
    return items;
  }, [showSummit]);

  const [view, setView] = useState<ForecastDashboardViewId>('6day');
  const active = views.some((v) => v.id === view) ? view : '6day';

  return (
    <>
      <InCardPills items={views} value={active} onSelect={(id) => setView(id as ForecastDashboardViewId)} label="Forecast views" />
      <div className="space-y-3 p-3 sm:p-4">
        {active === '6day' ? sixDay : null}
        {active === '48hr' ? fortyEight : null}
        {active === 'summit' ? summit : null}
        {active !== 'summit' ? writtenSevenDay : null}
      </div>
      {footer ? footer : null}
    </>
  );
}