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

function ItemContent({ item, iconOnly, crowded }: { item: SwitcherItem; iconOnly: boolean; crowded: boolean }) {
  if (iconOnly && item.icon) return <Icon name={item.icon} className="h-5 w-5 shrink-0" strokeWidth={2} />;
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
  iconOnly = false,
}: {
  items: SwitcherItem[];
  value: string;
  label: string;
  onSelect?: (id: string) => void;
  className?: string;
  /** Show just the icons; each label becomes the tooltip and the screen-reader name. Every item needs an icon. */
  iconOnly?: boolean;
}) {
  // A pick only counts while the page is still on the value it was made from;
  // once the new page arrives, `value` changes and the pick lapses on its own.
  const [picked, setPicked] = useState<{ from: string; id: string } | null>(null);
  const pending = picked && picked.from === value && picked.id !== value ? picked.id : null;
  const shown = pending ?? value;

  return (
    <nav aria-label={label} aria-busy={pending ? true : undefined} className={`switcher ${iconOnly ? 'switcher--icons' : ''} ${className}`}>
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
            aria-label={iconOnly ? item.label : undefined}
            title={iconOnly ? item.label : undefined}
            className="switcher-item gap-1.5"
          >
            <ItemContent item={item} iconOnly={iconOnly} crowded={items.length > 4} />
          </Link>
        ) : (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === value}
            onClick={() => onSelect?.(item.id)}
            aria-label={iconOnly ? item.label : undefined}
            title={iconOnly ? item.label : undefined}
            className="switcher-item gap-1.5"
          >
            <ItemContent item={item} iconOnly={iconOnly} crowded={items.length > 4} />
          </button>
        ),
      )}
    </nav>
  );
}
