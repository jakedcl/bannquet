'use client';

import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { InCardPills } from '@/components/mountain-weather/smart-card/InCardPills';

export type ForecastDashboardViewId = '6day' | '48hr' | 'summit';

export function ForecastDashboardViews({
  showSummit,
  keyMessagesStrip,
  sixDay,
  fortyEight,
  summit,
}: {
  showSummit: boolean;
  keyMessagesStrip: ReactNode;
  sixDay: ReactNode;
  fortyEight: ReactNode;
  summit: ReactNode;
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
  const showMatrixStrip = active !== 'summit';

  return (
    <>
      <InCardPills items={views} value={active} onSelect={(id) => setView(id as ForecastDashboardViewId)} label="Forecast views" />
      {showMatrixStrip ? keyMessagesStrip : null}
      <div className="space-y-3 p-3 sm:p-4">
        {active === '6day' ? sixDay : null}
        {active === '48hr' ? fortyEight : null}
        {active === 'summit' ? summit : null}
      </div>
    </>
  );
}