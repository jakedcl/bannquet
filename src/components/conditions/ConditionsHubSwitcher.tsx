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
        { id: 'stations', label: 'Stations', href: conditionsTabHref('stations'), icon: 'station' },
        { id: 'places', label: 'Places', href: conditionsTabHref('places'), icon: 'mountain' },
        { id: 'webcams', label: 'Webcams', href: conditionsTabHref('webcams'), icon: 'webcam' },
        { id: 'radar', label: 'Radar', href: conditionsTabHref('radar'), icon: 'radar' },
        { id: 'snow', label: 'Snow', href: conditionsTabHref('snow'), icon: 'snow' },
      ]}
    />
  );
}