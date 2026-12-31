'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { ConditionsHubSwitcher } from '@/components/conditions/ConditionsHubSwitcher';
import { headerConditionsTab } from '@/lib/sections';

/** Stations, Places, Webcams, Radar and Alerts in the top bar. Phones get the same row on the page instead. */
export function HeaderSectionNav() {
  const pathname = usePathname();
  const search = useSearchParams().toString();

  return (
    <div className="hidden shrink-0 md:block">
      {/* The bar outlives the page, so the key drops a pressed tab once its page has arrived. */}
      <ConditionsHubSwitcher
        key={`${pathname}?${search}`}
        value={headerConditionsTab(pathname, search)}
        className="switcher--banner switcher--bar"
        push
      />
    </div>
  );
}
