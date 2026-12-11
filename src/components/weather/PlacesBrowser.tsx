'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { chipClass, Tag } from '@/components/hub/Button';
import { MapSpotLink } from '@/components/map/MapSpotLink';
import { formatPlaceTemp, formatPlaceWind } from '@/lib/mountain-weather/hub-glance';
import {
  filterPlaces, isBrowsing, sortPlaces, type PlaceBrowseRow, type PlacesSort,
} from '@/lib/mountain-weather/places-browser';

const SORTS: Array<{ id: PlacesSort; label: string }> = [
  { id: 'elevation', label: 'Elevation' },
  { id: 'name', label: 'Name' },
  { id: 'warmest', label: 'Warmest' },
  { id: 'windiest', label: 'Windiest' },
];

/** The Places list: a few main mountains first, search and states for the rest. Forecast values, not readings. */
export function PlacesBrowser({ rows, states }: { rows: PlaceBrowseRow[]; states: Array<{ code: string; name: string }> }) {
  const [query, setQuery] = useState('');
  const [state, setState] = useState('all');
  const [sort, setSort] = useState<PlacesSort>('elevation');

  const opts = { query, state };
  const browsing = isBrowsing(opts);
  const shown = useMemo(() => sortPlaces(filterPlaces(rows, opts), sort), [rows, query, state, sort]); // eslint-disable-line react-hooks/exhaustive-deps
  const total = rows.filter((r) => !r.isBase).length;

  const groups = useMemo(() => {
    if (browsing) return [{ title: 'Main mountains', rows: shown }];
    const map = new Map<string, PlaceBrowseRow[]>();
    for (const r of shown) map.set(r.stateName, [...(map.get(r.stateName) ?? []), r]);
    return [...map].map(([title, list]) => ({ title, rows: list }));
  }, [browsing, shown]);

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <label className="block">
          <span className="block text-caption font-bold uppercase tracking-label text-ink-2">Search every mountain</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Name or area, across all ${total} mountains`}
            className="mt-1 min-h-11 w-full border-2 border-ink bg-surface px-3.5 text-body"
          />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="State">
          <button type="button" className={chipClass(state === 'all', 'min-h-11')} aria-pressed={state === 'all'} onClick={() => setState('all')}>All</button>
          {states.map((s) => (
            <button key={s.code} type="button" className={chipClass(state === s.code, 'min-h-11')} aria-pressed={state === s.code} onClick={() => setState(s.code)}>{s.name}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sort">
          <span className="text-meta font-semibold text-ink-2">Sort</span>
          {SORTS.map((s) => (
            <button key={s.id} type="button" className={chipClass(sort === s.id, 'min-h-11')} aria-pressed={sort === s.id} onClick={() => setSort(s.id)}>{s.label}</button>
          ))}
        </div>
      </div>

      <p className="text-meta text-ink-2" aria-live="polite">
        {browsing
          ? `Showing ${shown.length} main mountains. Search or pick a state to see all ${total}.`
          : `${shown.length} ${shown.length === 1 ? 'place' : 'places'}`}
      </p>

      {shown.length === 0 ? (
        <div className="panel bg-surface px-4 py-5 text-center">
          <p className="font-bold">Nothing matches that.</p>
          <p className="mt-1 text-meta text-ink-2">Try a shorter name, or pick All.</p>
        </div>
      ) : groups.map((g) => (
        <section key={g.title} className="panel bg-surface">
          <h2 className="flex items-center justify-between border-b-2 border-ink bg-surface-cream px-3.5 py-2.5 font-heading text-caption font-bold uppercase tracking-label">
            <span>{g.title}</span>
            <span className="font-normal normal-case text-ink-2">{g.rows.length}</span>
          </h2>
          <ul>
            {g.rows.map((r) => (
              <li key={r.id} className="flex min-h-16 items-center gap-3 border-b border-hairline px-3.5 py-3 last:border-b-0">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={r.href} className="text-body font-bold text-ink no-underline">{r.name}</Link>
                    {r.isBase ? <Tag kind="gray">Base area</Tag> : null}
                    {r.alert ? <Tag kind="warn">{r.alert.event}{r.alert.more > 0 ? ` +${r.alert.more}` : ''}</Tag> : null}
                    {r.snow ? <span title={`Measured at ${r.snow.stationName}, ${r.snow.distanceMi} mi away`}><Tag kind="outline">{r.snow.label}</Tag></span> : null}
                    {r.lists.map((list) => <Tag key={list} kind="green">{list}</Tag>)}
                  </div>
                  <p className="text-meta text-ink-2">
                    {r.sectionTitle} · {r.state.toUpperCase()}{r.elevationFt ? ` · ${r.elevationFt.toLocaleString('en-US')} ft` : ''}
                  </p>
                  {r.hasForecast && r.peakHref ? (
                    <p className="text-caption"><Link href={r.peakHref}>Peak page</Link></p>
                  ) : null}
                </div>
                {r.hasForecast ? (
                  <div className="max-w-[7.5rem] shrink-0 text-right tabular-nums">
                    <p className="text-title font-bold leading-none">{formatPlaceTemp(r.tempF)}</p>
                    <p className="mt-1 text-caption text-ink-2">{formatPlaceWind(r.wind)}</p>
                  </div>
                ) : (
                  <p className="max-w-24 shrink-0 text-right text-caption text-ink-2">No forecast page yet</p>
                )}
                <MapSpotLink map="weather" lat={r.lat} lng={r.lng} label={r.name} className="-m-3 p-3" />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="text-meta text-ink-2">
        These are NWS forecast values for each mountain&apos;s point, not readings. For what instruments nearby are measuring, open a mountain and tap Now, or see{' '}
        <Link href="/weather/stations">all stations</Link>.
      </p>
    </div>
  );
}
