'use client';

import { Switcher } from '@/components/hub/Switcher';

/** List | Map toggle for Conditions browse indexes (Mountains, Freshwater, Saltwater). */
export function ConditionsIndexSwitcher({
  label,
  value,
  listHref,
  mapHref,
  className = '',
}: {
  label: string;
  value: 'list' | 'map';
  listHref: string;
  mapHref: string;
  className?: string;
}) {
  return (
    <Switcher
      label={`${label} view`}
      value={value}
      className={className}
      items={[
        { id: 'list', label: 'List', href: listHref, icon: 'list' },
        { id: 'map', label: 'Map', href: mapHref, icon: 'map' },
      ]}
    />
  );
}