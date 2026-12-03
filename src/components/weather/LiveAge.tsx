'use client';

import { useEffect, useState } from 'react';
import { minutesSince } from '@/lib/age-text';
import { formatObservationAge } from '@/lib/mountain-weather/format-display';
import { elapsedText } from '@/lib/mountain-weather/station-links';

/**
 * The current time in the browser, ticking once a minute; null until the page has mounted (so server and first client
 * render agree). A reading's age is worked out from this, not at load time: the station list is cached for minutes
 * on the server and at the edge, so an age fixed at load can understate the real one by 15 minutes.
 */
export function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  return now;
}

/** Whole minutes since `observedAt`; the load-time age until the browser clock is known, or when there is no time. */
export function liveAgeMinutes(observedAt: string | null | undefined, loadedAge: number | null | undefined, now: number | null): number | null {
  if (now !== null && observedAt) {
    const minutes = minutesSince(observedAt, now);
    if (minutes !== null) return Math.max(0, Math.round(minutes));
  }
  return loadedAge ?? null;
}

/**
 * A reading's age, worked out from its own time. `ago` reads "5 min ago"; `elapsed` reads "1 h 5 min" (the caller adds
 * "ago" where it wants it). A plain component, so server pages can render it.
 */
export function LiveAge({
  observedAt,
  ageMinutes,
  kind = 'ago',
}: {
  observedAt?: string | null;
  ageMinutes?: number | null;
  kind?: 'ago' | 'elapsed';
}) {
  const now = useNow();
  const minutes = liveAgeMinutes(observedAt, ageMinutes, now);
  if (minutes === null) return null;
  return <>{kind === 'ago' ? formatObservationAge(minutes) : elapsedText(minutes)}</>;
}
