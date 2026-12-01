'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { FilterPills } from '@/components/ui/FilterPills';
import { SearchBar } from '@/components/ui/SearchBar';
import { chipClass } from '@/components/hub/Button';
import { saltwaterHref, type SaltwaterStateFilter } from '@/lib/fishing/saltwater-rows';
import { statenIslandAreaStations } from '@/lib/fishing/staten-island-hub';
import { stationQueryParam, type SaltwaterPlace } from '@/lib/fishing/tide-stations';

type StationIndexRow = {
  id: string;
  name: string;
  state: string;
  slug: string | null;
  waterTemp: boolean;
  popular: boolean;
};

const STATE_FILTERS = ['All', 'NY', 'NJ', 'CT', 'RI', 'MA', 'ME', 'NH', 'PA', 'DE', 'MD'] as const;

function hrefForStation(
  station: StationIndexRow,
  stateFilter: SaltwaterStateFilter,
): string {
  const param = station.slug ?? station.id;
  return saltwaterHref(stateFilter, param);
}

export function SaltwaterStationPicker({
  current,
  popular,
  coastState,
}: {
  current: SaltwaterPlace;
  popular: StationIndexRow[];
  coastState: SaltwaterStateFilter;
}) {
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState<string>('All');
  const [allStations, setAllStations] = useState<StationIndexRow[] | null>(null);
  const [loadError, setLoadError] = useState(false);

  const currentParam = stationQueryParam(current);

  async function ensureStations() {
    if (allStations || loadError) return;
    try {
      const response = await fetch('/api/fishing/saltwater-stations');
      if (!response.ok) throw new Error('stations');
      const body = (await response.json()) as { stations: StationIndexRow[] };
      setAllStations(body.stations);
    } catch {
      setLoadError(true);
    }
  }

  const shown = useMemo(() => {
    const pool = allStations ?? [];
    const needle = query.trim().toLowerCase();
    return pool.filter((station) => {
      if (stateFilter !== 'All' && station.state !== stateFilter) return false;
      if (!needle) return true;
      return `${station.name} ${station.id} ${station.state}`.toLowerCase().includes(needle);
    }).slice(0, 80);
  }, [allStations, query, stateFilter]);

  const statenStations = useMemo(() => statenIslandAreaStations(), []);

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-2">
        Tides, forecast, and solunar follow the station you pick. Pick any NOAA CO-OPS tide station in the Northeast catalog.
      </p>
      <p className="text-xs font-bold uppercase text-ink-2">Popular shortcuts</p>
      <p className="text-sm text-ink-2">
        These eight chips jump to the same stations in the searchable list below — not a separate set.
      </p>
      <div className="flex gap-2 max-md:flex-nowrap max-md:overflow-x-auto md:flex-wrap" role="group" aria-label="Popular station shortcuts">
        {popular.map((station) => {
          const param = station.slug ?? station.id;
          const on = param === currentParam;
          return (
            <Link
              key={station.id}
              href={saltwaterHref(coastState, param)}
              aria-current={on ? 'page' : undefined}
              className={chipClass(on)}
            >
              {station.name}
            </Link>
          );
        })}
      </div>
      <p className="text-xs font-bold uppercase text-ink-2">Staten Island area</p>
      <p className="text-sm text-ink-2">
        The five CO-OPS tide places from the original shore board. Water and wind use the nearest reporting sensor when a station has no live readings.
      </p>
      <div className="flex gap-2 max-md:flex-nowrap max-md:overflow-x-auto md:flex-wrap" role="group" aria-label="Staten Island area tide stations">
        {statenStations.map((place) => {
          const param = stationQueryParam(place);
          const on = param === currentParam;
          return (
            <Link
              key={place.id}
              href={saltwaterHref(coastState, param)}
              aria-current={on ? 'page' : undefined}
              className={chipClass(on)}
            >
              {place.label}
            </Link>
          );
        })}
      </div>
      <button
        type="button"
        className="text-sm font-bold underline"
        onClick={() => { void ensureStations(); }}
      >
        {allStations ? 'Search all stations' : 'Load all stations to search'}
      </button>
      {loadError ? <p className="text-sm font-bold">Station list did not load.</p> : null}
      {allStations ? (
        <>
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Station name, state, or CO-OPS id"
          />
          <FilterPills
            label="State"
            value={stateFilter}
            options={STATE_FILTERS.map((item) => ({ id: item, label: item }))}
            onChange={setStateFilter}
          />
          {shown.length === 0 ? <p className="text-sm">Nothing matches.</p> : null}
          <ul className="max-h-56 space-y-1 overflow-y-auto text-sm">
            {shown.map((station) => {
              const param = station.slug ?? station.id;
              const on = param === currentParam;
              return (
                <li key={station.id}>
                  <Link
                    href={hrefForStation(station, coastState)}
                    aria-current={on ? 'page' : undefined}
                    className={on ? 'font-bold' : 'underline'}
                  >
                    {station.name}
                    <span className="text-ink-2"> · {station.state}</span>
                    {station.waterTemp ? <span className="text-ink-2"> · water temp</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </div>
  );
}