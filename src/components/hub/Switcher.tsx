'use client';

import { useState } from 'react';
import Link from 'next/link';

export type SwitcherItem = { id: string; label: string; href?: string };

/**
 * Segmented control: one row of choices in a sunken track, the chosen one
 * yellow. With `href` on each item it is navigation (e.g. `?tab=` on a
 * weather place); with `onSelect` it is a client-side toggle.
 *
 * A link choice lights up the moment it is pressed. The page behind it can
 * take a few seconds to arrive (weather sources are slow), and without this
 * the press looks like it did nothing.
 */
export function Switcher({
  items,
  value,
  label,
  onSelect,
  className = '',
}: {
  items: SwitcherItem[];
  value: string;
  label: string;
  onSelect?: (id: string) => void;
  className?: string;
}) {
  // A pick only counts while the page is still on the value it was made from;
  // once the new page arrives, `value` changes and the pick lapses on its own.
  const [picked, setPicked] = useState<{ from: string; id: string } | null>(null);
  const pending = picked && picked.from === value && picked.id !== value ? picked.id : null;
  const shown = pending ?? value;

  return (
    <nav aria-label={label} aria-busy={pending ? true : undefined} className={`switcher ${className}`}>
      {items.map((item) =>
        item.href ? (
          <Link
            key={item.id}
            href={item.href}
            scroll={false}
            replace
            data-no-motion=""
            onClick={() => setPicked({ from: value, id: item.id })}
            aria-current={item.id === shown ? 'page' : undefined}
            className="switcher-item"
          >
            {item.label}
          </Link>
        ) : (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === value}
            onClick={() => onSelect?.(item.id)}
            className="switcher-item"
          >
            {item.label}
          </button>
        ),
      )}
    </nav>
  );
}
