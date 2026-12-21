'use client';

import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { InCardPills } from '@/components/mountain-weather/smart-card/InCardPills';

export type ForecastDashboardViewId = '6day' | '48hr';

export function ForecastDashboardViews({ sixDay, fortyEight }: { sixDay: ReactNode; fortyEight: ReactNode }) {
  const views = useMemo(
    () =>
      [
        { id: '6day' as const, label: '6-Day' },
        { id: '48hr' as const, label: '48hr' },
      ] satisfies { id: ForecastDashboardViewId; label: string }[],
    [],
  );

  const [view, setView] = useState<ForecastDashboardViewId>('6day');
  const active = views.some((v) => v.id === view) ? view : '6day';

  return (
    <>
      <InCardPills items={views} value={active} onSelect={(id) => setView(id as ForecastDashboardViewId)} label="Forecast range" />
      <div className="space-y-2 px-2 py-2 sm:px-2.5 sm:py-2.5">
        {active === '6day' ? sixDay : null}
        {active === '48hr' ? fortyEight : null}
      </div>
    </>
  );
}