'use client';

import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { InCardPills } from '@/components/mountain-weather/smart-card/InCardPills';

export type ForecastDashboardViewId = 'hourly' | '7day' | 'summit';

export function ForecastDashboardViews({
  showSummit,
  summitMtnHourly,
  hourlyGrid,
  hourlySummit,
  sevenDay,
  summit,
  footer,
}: {
  showSummit: boolean;
  summitMtnHourly: boolean;
  hourlyGrid: ReactNode;
  hourlySummit: ReactNode;
  sevenDay: ReactNode;
  summit: ReactNode;
  footer: ReactNode;
}) {
  const views = useMemo(() => {
    const items: { id: ForecastDashboardViewId; label: string }[] = [
      { id: 'hourly', label: 'Hourly' },
      { id: '7day', label: '7-Day' },
    ];
    if (showSummit) items.push({ id: 'summit', label: 'Summit' });
    return items;
  }, [showSummit]);

  const [view, setView] = useState<ForecastDashboardViewId>('hourly');
  const [hourlySource, setHourlySource] = useState<'grid' | 'summit'>('grid');

  const active = views.some((v) => v.id === view) ? view : 'hourly';

  return (
    <>
      <InCardPills items={views} value={active} onSelect={(id) => setView(id as ForecastDashboardViewId)} label="Forecast views" />
      <div className="space-y-3 p-3 sm:p-4">
        {active === 'hourly' ? (
          <>
            {summitMtnHourly ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={`chip ${hourlySource === 'grid' ? 'chip-on' : ''}`}
                  aria-pressed={hourlySource === 'grid'}
                  onClick={() => setHourlySource('grid')}
                >
                  NWS Grid
                </button>
                <button
                  type="button"
                  className={`chip ${hourlySource === 'summit' ? 'chip-on' : ''}`}
                  aria-pressed={hourlySource === 'summit'}
                  onClick={() => setHourlySource('summit')}
                >
                  Summit hourly
                </button>
              </div>
            ) : null}
            {summitMtnHourly && hourlySource === 'summit' ? hourlySummit : hourlyGrid}
          </>
        ) : null}
        {active === '7day' ? sevenDay : null}
        {active === 'summit' ? summit : null}
      </div>
      {footer ? <div className="border-t border-hairline">{footer}</div> : null}
    </>
  );
}