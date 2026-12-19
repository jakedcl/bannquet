'use client';

import { ConditionsCategorySwitcher } from '@/components/conditions/ConditionsCategorySwitcher';
import type { ConditionsTab } from '@/lib/conditions/hub-query';
import { conditionsTabHref } from '@/lib/conditions/hub-paths';

export function ConditionsHubSwitcher({ value }: { value: ConditionsTab }) {
  return (
    <ConditionsCategorySwitcher
      label="Conditions"
      value={value}
      className="w-full min-w-0 max-w-full sm:w-auto"
      items={[
        { id: 'now', label: 'Now', href: conditionsTabHref('now'), icon: 'forecast' },
        { id: 'places', label: 'Places', href: conditionsTabHref('places'), icon: 'mountain' },
        { id: 'stations', label: 'Stations', href: conditionsTabHref('stations'), icon: 'station' },
        { id: 'webcams', label: 'Webcams', href: conditionsTabHref('webcams'), icon: 'webcam' },
      ]}
    />
  );
}