import { ConditionsHubSwitcher } from '@/components/conditions/ConditionsHubSwitcher';
import type { ConditionsTab } from '@/lib/conditions/hub-query';

/** Phones only: the five Conditions pages as a full-width bar right under the top bar, which holds them from `md` up. */
export function ConditionsSubnav({ value }: { value: ConditionsTab | null }) {
  return (
    <div className="subnav md:hidden">
      <ConditionsHubSwitcher value={value} className="switcher--banner" />
    </div>
  );
}
