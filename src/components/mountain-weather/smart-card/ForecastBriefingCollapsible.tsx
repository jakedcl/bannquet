'use client';

import type { ReactNode } from 'react';
import { FlatCollapsible } from '@/components/mountain-weather/FlatCollapsible';

/** Collapsed-by-default forecaster briefing at the bottom of the forecast card. */
export function ForecastBriefingCollapsible({ children }: { children: ReactNode }) {
  return (
    <FlatCollapsible
      anchorId="briefing"
      title="Forecaster's briefing"
      subtitle="Read more"
      defaultOpen={false}
      className="scroll-mt-20"
    >
      {children}
    </FlatCollapsible>
  );
}