'use client';

import { LiveAge, liveAgeMinutes, useNow } from '@/components/weather/LiveAge';
import { stationKindLabel, type StationCardKind } from '@/lib/mountain-weather/station-kind';

/** "Live weather station · 6 min ago · MW Mesonet", the small line at the top of a station card. It drops "Live" by itself once the reading is an hour old. */
export function StationKindLine({
  kind,
  canBeLive,
  dot,
  observedAt,
  ageMinutes,
  late,
  source,
}: {
  kind: StationCardKind;
  canBeLive: boolean;
  /** Dot color for a card that is not live. */
  dot: string;
  observedAt: string | null;
  ageMinutes: number | null;
  /** "Late" or "Not live", when the reading is not current. */
  late: string | null;
  source: string | null;
}) {
  const now = useNow();
  const { text, live } = stationKindLabel(kind, canBeLive, liveAgeMinutes(observedAt, ageMinutes, now));
  // The page is cached, so a reading that was fresh when it was built can be an hour old by now.
  const lapsed = canBeLive && !live && dot === 'bg-ok';
  // Each part stays whole, so a narrow card breaks the line between parts.
  return (
    <span className={`block text-[11px] leading-tight ${live ? 'text-ok' : ''}`}>
      <span className={`whitespace-nowrap ${live ? 'font-bold' : ''}`}>
        <span className={`mr-1 inline-block h-1.5 w-1.5 rounded-full ${live ? 'bg-ok' : lapsed ? 'bg-yellow-deep' : dot}`} aria-hidden="true" />
        {text}
      </span>
      {late ? ` · ${late}` : ''}
      {' · '}
      <span className="whitespace-nowrap">
        {observedAt || ageMinutes !== null ? <LiveAge observedAt={observedAt} ageMinutes={ageMinutes} /> : 'time unknown'}
      </span>
      {source ? ` · ${source}` : ''}
    </span>
  );
}
