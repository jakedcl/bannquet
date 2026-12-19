'use client';

import { ConditionsCategorySwitcher } from '@/components/conditions/ConditionsCategorySwitcher';
import type { NowSubTab } from '@/lib/conditions/hub-query';
import { nowSubTabHref } from '@/lib/conditions/hub-paths';

export function NowSubSwitcher({ value }: { value: NowSubTab }) {
  return (
    <ConditionsCategorySwitcher
      label="Now"
      value={value}
      className="mb-4 w-full min-w-0 sm:w-auto"
      items={[
        { id: 'overview', label: 'Overview', href: nowSubTabHref('overview'), icon: 'grid' },
        { id: 'alerts', label: 'Alerts', href: nowSubTabHref('alerts'), icon: 'alert' },
        { id: 'radar', label: 'Radar', href: nowSubTabHref('radar'), icon: 'radar' },
        { id: 'snow', label: 'Snow', href: nowSubTabHref('snow'), icon: 'snow' },
      ]}
    />
  );
}