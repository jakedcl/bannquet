'use client';

import { useEffect } from 'react';
import { mountainPlaceLegacyHash } from '@/lib/mountain-weather/mountain-place-tabs';
import type { MountainPlaceTabId } from '@/lib/mountain-weather/mountain-place-tabs';

/** Scrolls to #live / #snow / #radar when a legacy ?tab= URL opens the unified main page. */
export function PlaceLegacyTabScroll({ tab }: { tab: MountainPlaceTabId }) {
  const hash = mountainPlaceLegacyHash(tab);
  useEffect(() => {
    if (!hash) return;
    const id = hash.replace(/^#/, '');
    const run = () => document.getElementById(id)?.scrollIntoView({ block: 'start' });
    run();
    const t = window.setTimeout(run, 400);
    return () => window.clearTimeout(t);
  }, [hash]);
  return null;
}