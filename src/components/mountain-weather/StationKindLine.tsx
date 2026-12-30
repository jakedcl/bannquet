'use client';

import { liveAgeMinutes, useNow } from '@/components/weather/LiveAge';
import { stationKindLabel, type StationCardKind } from '@/lib/mountain-weather/station-kind';

/** "Live weather station" at the top of a station card. It drops "Live" by itself once the reading is an hour old. */
export function StationKindLine({
  kind,
  canBeLive,
  dot,
  observedAt,
  ageMinutes,
}: {
  kind: StationCardKind;
  canBeLive: boolean;
  /** Dot color for a card that is not live. */
  dot: string;
  observedAt: string | null;
  ageMinutes: number | null;
}) {
  const now = useNow();
  const { text, live } = stationKindLabel(kind, canBeLive, liveAgeMinutes(observedAt, ageMinutes, now));
  // The page is cached, so a reading that was fresh when it was built can be an hour old by now.
  const lapsed = canBeLive && !live && dot === 'bg-ok';
  return (
    <span className={live ? 'font-bold text-ok' : ''}>
      <span className={`mr-1 inline-block h-1.5 w-1.5 rounded-full ${live ? 'bg-ok' : lapsed ? 'bg-yellow-deep' : dot}`} aria-hidden="true" />
      {text}
    </span>
  );
}
