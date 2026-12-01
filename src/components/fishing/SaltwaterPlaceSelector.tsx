'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SearchBar } from '@/components/ui/SearchBar';
import {
  buildSaltwaterPickerEntries,
  filterSaltwaterPickerEntries,
  pickerEntryMatchesStation,
  type SaltwaterPickerEntry,
  type StationIndexRow,
} from '@/lib/fishing/saltwater-selector';
import { stationQueryParam, type SaltwaterPlace } from '@/lib/fishing/tide-stations';
import type { SaltwaterStateFilter } from '@/lib/fishing/saltwater-rows';

export function SaltwaterPlaceSelector({
  current,
  coastState,
}: {
  current: SaltwaterPlace;
  coastState: SaltwaterStateFilter;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [stations, setStations] = useState<StationIndexRow[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch('/api/fishing/saltwater-stations')
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<{ stations: StationIndexRow[] }>;
      })
      .then((body) => {
        if (!cancelled) setStations(body.stations);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function onPointer(event: MouseEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onPointer);
    return () => document.removeEventListener('mousedown', onPointer);
  }, []);

  const entries = useMemo(() => {
    if (!stations) return [] as SaltwaterPickerEntry[];
    return buildSaltwaterPickerEntries(stations, coastState);
  }, [coastState, stations]);

  const shown = useMemo(
    () => filterSaltwaterPickerEntries(entries, query),
    [entries, query],
  );

  const currentParam = stationQueryParam(current);
  const active = shown.find((entry) => pickerEntryMatchesStation(entry, current, null))
    ?? entries.find((entry) => entry.kind === 'tide' && entry.tideStationId === current.id);

  return (
    <div ref={wrapRef} className="space-y-2">
      <p className="text-sm text-ink-2">
        Pick one tide station or shore place. Tides and forecast follow the NOAA station tied to your choice — there is no all-stations view.
      </p>
      <p className="text-sm">
        <span className="font-bold">Showing:</span>{' '}
        {current.label}
        <span className="text-ink-2"> · {current.officialName}</span>
        {current.state ? <span className="text-ink-2"> · {current.state}</span> : null}
      </p>
      <div className="relative">
        <SearchBar
          value={query}
          onChange={(value) => {
            setQuery(value);
            setOpen(true);
          }}
          placeholder="Tide station, shore park, state, or CO-OPS id"
          label="Find a saltwater place or tide station"
        />
        {open && stations ? (
          <ul
            className="well absolute z-20 mt-1 max-h-64 w-full space-y-1 overflow-y-auto bg-white p-2 text-sm shadow"
            role="listbox"
            aria-label="Saltwater places"
          >
            {shown.length === 0 ? (
              <li className="px-2 py-1 text-ink-2">Nothing matches.</li>
            ) : (
              shown.map((entry) => {
                const on = active ? entry.id === active.id : entry.kind === 'tide' && entry.href.includes(`station=${currentParam}`);
                return (
                  <li key={entry.id}>
                    <Link
                      href={entry.href}
                      role="option"
                      aria-selected={on}
                      className={`block min-h-11 rounded px-2 py-1 ${on ? 'font-bold bg-surface-cream' : 'underline'}`}
                      onClick={() => {
                        setOpen(false);
                        setQuery('');
                      }}
                    >
                      <span className="block truncate" title={entry.label}>{entry.label}</span>
                      <span className="block truncate text-caption text-ink-2" title={entry.detail}>
                        {entry.kind === 'shore' ? 'Shore spot' : 'Tide station'} · {entry.detail}
                      </span>
                    </Link>
                  </li>
                );
              })
            )}
          </ul>
        ) : null}
      </div>
      {!stations && !loadError ? <p className="text-sm text-ink-2">Loading station catalog…</p> : null}
      {loadError ? <p className="text-sm font-bold">Station list did not load. Refresh to try again.</p> : null}
    </div>
  );
}