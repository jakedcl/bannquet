'use client';

import { Switcher, type SwitcherItem } from '@/components/hub/Switcher';

/** Client-only segmented switcher inside a smart dashboard card (no navigation). */
export function InCardPills({
  items,
  value,
  onSelect,
  label,
}: {
  items: SwitcherItem[];
  value: string;
  onSelect: (id: string) => void;
  label: string;
}) {
  if (items.length <= 1) return null;
  return (
    <div className="border-b border-hairline bg-surface-cream px-2.5 py-1 sm:px-3">
      <Switcher
        label={label}
        items={items}
        value={value}
        onSelect={onSelect}
        className="switcher--compact w-full max-w-full"
      />
    </div>
  );
}