'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import { InCardPills } from '@/components/mountain-weather/smart-card/InCardPills';

export function SnowDashboardViews({
  views,
  measured,
  avalanche,
  snowpack,
}: {
  views: { id: string; label: string }[];
  measured: ReactNode;
  avalanche: ReactNode;
  snowpack: ReactNode;
}) {
  const [view, setView] = useState(views[0]?.id ?? 'measured');
  const active = views.some((v) => v.id === view) ? view : views[0]?.id;

  return (
    <>
      <InCardPills items={views} value={active ?? ''} onSelect={setView} label="Snow views" />
      <div className="space-y-3 p-3 sm:p-4">
        {active === 'measured' ? measured : null}
        {active === 'avalanche' ? avalanche : null}
        {active === 'snowpack' ? snowpack : null}
      </div>
    </>
  );
}