'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Icon, type IconName } from '@/components/icons/Icon';

export type SwitcherItem = { id: string; label: string; href?: string; icon?: IconName };

/** Many choices leave no room for icons on a phone, so there they only show from `sm` up. */
function ItemIcon({ name, crowded }: { name?: IconName; crowded: boolean }) {
  if (!name) return null;
  return <Icon name={name} className={`h-4 w-4 shrink-0 ${crowded ? 'max-sm:hidden' : ''}`} strokeWidth={2} />;
}

function ItemContent({ item, stacked, crowded }: { item: SwitcherItem; stacked: boolean; crowded: boolean }) {
  if (stacked && item.icon) {
    return (
      <>
        <Icon name={item.icon} className="h-5 w-5 shrink-0" strokeWidth={2} />
        <span>{item.label}</span>
      </>
    );
  }
  return (
    <>
      <ItemIcon name={item.icon} crowded={crowded} />
      {item.label}
    </>
  );
}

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
  stacked = false,
  push = false,
}: {
  items: SwitcherItem[];
  value: string;
  label: string;
  onSelect?: (id: string) => void;
  className?: string;
  /** Icon on top, small label under it, like a phone tab bar. Every item needs an icon. */
  stacked?: boolean;
  /** Links open a new page: Back returns here and the page starts at the top. By default a link swaps the view in place. */
  push?: boolean;
}) {
  // A pick only counts while the page is still on the value it was made from;
  // once the new page arrives, `value` changes and the pick lapses on its own.
  const [picked, setPicked] = useState<{ from: string; id: string } | null>(null);
  const pending = picked && picked.from === value && picked.id !== value ? picked.id : null;
  const shown = pending ?? value;

  return (
    <nav aria-label={label} aria-busy={pending ? true : undefined} className={`switcher ${stacked ? 'switcher--stacked' : ''} ${className}`}>
      {items.map((item) =>
        item.href ? (
          <Link
            key={item.id}
            href={item.href}
            scroll={push}
            replace={!push}
            data-no-motion=""
            onClick={() => setPicked({ from: value, id: item.id })}
            aria-current={item.id === shown ? 'page' : undefined}
            className="switcher-item gap-1.5"
          >
            <ItemContent item={item} stacked={stacked} crowded={items.length > 4} />
          </Link>
        ) : (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === value}
            onClick={() => onSelect?.(item.id)}
            className="switcher-item gap-1.5"
          >
            <ItemContent item={item} stacked={stacked} crowded={items.length > 4} />
          </button>
        ),
      )}
    </nav>
  );
}
