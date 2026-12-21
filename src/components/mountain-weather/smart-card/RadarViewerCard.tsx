'use client';

import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { InCardPills } from '@/components/mountain-weather/smart-card/InCardPills';

/** Single-frame radar / satellite / outlook viewer with in-card category pills. */
export function RadarViewerCard({
  radar,
  satellite,
  lightning,
  outlooks,
}: {
  radar: ReactNode;
  satellite: ReactNode;
  lightning: ReactNode;
  outlooks: ReactNode;
}) {
  const views = useMemo(() => {
    const items: { id: string; label: string }[] = [];
    if (radar) items.push({ id: 'radar', label: 'Radar' });
    if (satellite) items.push({ id: 'satellite', label: 'Satellite' });
    if (lightning) items.push({ id: 'lightning', label: 'Lightning' });
    if (outlooks) items.push({ id: 'outlooks', label: 'Outlooks' });
    return items;
  }, [radar, satellite, lightning, outlooks]);

  const [view, setView] = useState(views[0]?.id ?? 'radar');
  const active = views.some((v) => v.id === view) ? view : views[0]?.id;

  if (!views.length) return null;

  return (
    <section className="panel scroll-mt-20">
      <header className="border-b border-hairline px-3 py-2 sm:px-4">
        <h2 className="font-heading text-meta font-bold uppercase tracking-wide">Maps & radar</h2>
      </header>
      <InCardPills items={views} value={active ?? ''} onSelect={setView} label="Map products" />
      <div className="space-y-3 p-3 sm:p-4">
        {active === 'radar' ? radar : null}
        {active === 'satellite' ? satellite : null}
        {active === 'lightning' ? lightning : null}
        {active === 'outlooks' ? outlooks : null}
      </div>
    </section>
  );
}