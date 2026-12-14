'use client';

import { usePathname } from 'next/navigation';
import { Switcher } from '@/components/hub/Switcher';
import { MAP_TYPES } from '@/lib/maps/map-types';

/** Switch between the four hosted maps (hub uses the same control above the map buttons). */
export function MapTypeSwitcher({ className = '' }: { className?: string }) {
  const pathname = usePathname();
  const active = MAP_TYPES.find((type) => pathname === type.href)?.id ?? '';
  return (
    <Switcher
      label="Map type"
      value={active}
      items={MAP_TYPES.map((type) => ({ id: type.id, label: type.label, href: type.href }))}
      className={className}
    />
  );
}