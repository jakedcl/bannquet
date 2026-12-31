'use client';

import { useCallback, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { HomePlaceSelector, type HomePlaceSelectorRow } from '@/components/home/HomePlaceSelector';

const NO_PLACES: HomePlaceSelectorRow[] = [];

/** Place search in the desktop top bar: the mountain picker's search and suggestions, with the list fetched on first use. */
export function HeaderPlaceSearch() {
  const pathname = usePathname();
  const [places, setPlaces] = useState<HomePlaceSelectorRow[]>(NO_PLACES);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const asked = useRef(false);

  const load = useCallback(() => {
    if (asked.current) return;
    asked.current = true;
    setStatus('loading');
    fetch('/api/places')
      .then((response) => {
        if (!response.ok) throw new Error('places');
        return response.json() as Promise<{ places: HomePlaceSelectorRow[] }>;
      })
      .then((body) => {
        setPlaces(body.places);
        setStatus('ready');
      })
      .catch(() => {
        asked.current = false;
        setStatus('error');
      });
  }, []);

  return (
    <div className="hidden min-w-0 max-w-sm flex-1 pl-2 lg:block">
      <HomePlaceSelector
        key={pathname}
        variant="nav"
        places={places}
        status={status}
        onOpen={load}
        placeLinkMode="place"
      />
    </div>
  );
}
