import type { ReactNode } from 'react';
import { ConditionsTabViewSwitcher, conditionsTabHasViewSwitcher } from '@/components/conditions/ConditionsTabViewSwitcher';
import type { ConditionsTab } from '@/lib/conditions/hub-query';

/** Alerts strip (optional) and tab view toggle on one row on desktop; stacked on mobile. */
export function ConditionsHubStripAndViewRow({
  tab,
  search,
  strip,
}: {
  tab: ConditionsTab;
  search: Record<string, string | string[] | undefined>;
  strip: ReactNode;
}) {
  const hasViewSwitcher = conditionsTabHasViewSwitcher(tab);
  const viewSwitcher = hasViewSwitcher ? <ConditionsTabViewSwitcher tab={tab} search={search} /> : null;

  if (!strip && !viewSwitcher) return null;

  return (
    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
      {strip ? <div className="min-w-0 w-full flex-1">{strip}</div> : null}
      {viewSwitcher ? (
        <div
          className={`shrink-0 ${strip ? 'w-full sm:w-auto' : 'flex w-full justify-end sm:ml-auto sm:w-auto'}`}
        >
          {viewSwitcher}
        </div>
      ) : null}
    </div>
  );
}