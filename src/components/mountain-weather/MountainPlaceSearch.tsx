'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { chipClass } from '@/components/hub/Button';

export type MountainPlaceSearchItem = {
  name: string;
  href: string;
  sectionTitle: string;
  stateName: string;
};

export type MountainPlaceShortcut = {
  name: string;
  href: string;
};

export function MountainPlaceSearch({
  places,
  shortcuts,
}: {
  places: MountainPlaceSearchItem[];
  shortcuts?: MountainPlaceShortcut[];
}) {
  const [query, setQuery] = useState('');
  const hits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return places
      .filter((p) => p.name.toLowerCase().includes(q) || p.sectionTitle.toLowerCase().includes(q))
      .slice(0, 12);
  }, [places, query]);

  return (
    <div className="panel px-4 py-3">
      <label className="block text-sm font-bold uppercase tracking-wide" htmlFor="mw-place-search">
        Find a mountain
      </label>
      <div className="mt-2 border border-hairline bg-white p-2.5">
        <input
          id="mw-place-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Marcy, Washington, Stratton…"
          className="w-full border border-hairline bg-page px-3 py-2 text-sm"
          autoComplete="off"
        />
        {shortcuts && shortcuts.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {shortcuts.map((shortcut) => (
              <Link
                key={shortcut.href}
                href={shortcut.href}
                className={chipClass(false, '!min-h-10 !px-2.5 !py-1 !text-caption normal-case')}
              >
                {shortcut.name}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
      {query.trim() && hits.length === 0 ? (
        <p className="mt-2 text-sm text-ink-2">No matching places.</p>
      ) : null}
      {hits.length > 0 ? (
        <ul className="mt-2 max-h-48 overflow-y-auto border border-hairline bg-white text-sm">
          {hits.map((hit) => (
            <li key={hit.href} className="border-b border-hairline last:border-0">
              <Link href={hit.href} className="block px-3 py-2 no-underline hover:bg-surface-cream">
                <span className="font-bold text-ink">{hit.name}</span>
                <span className="text-ink-2">
                  {' '}
                  · {hit.sectionTitle}, {hit.stateName}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}