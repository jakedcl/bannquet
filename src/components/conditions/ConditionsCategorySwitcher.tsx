'use client';

import { Switcher, type SwitcherItem } from '@/components/hub/Switcher';

/** Multi-tab hero switcher for Conditions category pages (Mountains, Freshwater, Saltwater). */
export function ConditionsCategorySwitcher({
  label,
  value,
  items,
  className = '',
}: {
  label: string;
  value: string;
  items: SwitcherItem[];
  className?: string;
}) {
  return <Switcher label={label} value={value} items={items} className={className} />;
}