'use client';

import { Switcher } from '@/components/hub/Switcher';
import type { ConditionsTab } from '@/lib/conditions/hub-query';
import { conditionsTabHref } from '@/lib/conditions/hub-paths';

/** The five Conditions pages, each an icon with its name, on the right of the green title band (a full-width row under the title on phones). */
export function ConditionsHubSwitcher({ value, className = 'switcher--banner' }: { value: ConditionsTab | null; className?: string }) {
  return (
    <Switcher
      label="Conditions"
      value={value ?? ''}
      stacked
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
