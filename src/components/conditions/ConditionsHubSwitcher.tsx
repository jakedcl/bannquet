'use client';

import { Switcher } from '@/components/hub/Switcher';
import type { ConditionsTab } from '@/lib/conditions/hub-query';
import { conditionsTabHref } from '@/lib/conditions/hub-paths';

/** The five Conditions pages, each an icon with its name. In the top bar from `md` up; phones get it as a bar under it (`ConditionsSubnav`). */
export function ConditionsHubSwitcher({
  value,
  className = 'switcher--banner',
  push,
}: {
  value: ConditionsTab | null;
  className?: string;
  push?: boolean;
}) {
  return (
    <Switcher
      label="Conditions"
      value={value ?? ''}
      stacked
      push={push}
      className={className}
      items={[
        { id: 'stations', label: 'Stations', href: conditionsTabHref('stations'), icon: 'station' },
        { id: 'places', label: 'Places', href: conditionsTabHref('places'), icon: 'mountain' },
        { id: 'webcams', label: 'Webcams', href: conditionsTabHref('webcams'), icon: 'webcam' },
        { id: 'radar', label: 'Radar', href: conditionsTabHref('radar'), icon: 'radar' },
        { id: 'alerts', label: 'Alerts', href: conditionsTabHref('alerts'), icon: 'alert' },
      ]}
    />
  );
}
