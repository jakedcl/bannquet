'use client';

import { useRouter } from 'next/navigation';
import { UnifiedFilterBar } from '@/components/catalog/UnifiedFilterBar';
import { chipClass } from '@/components/hub/Button';
import {
  showWaterTypeKindPills,
  type FreshwaterSortToggle,
} from '@/lib/fishing/freshwater-filter-ui';
import type { FreshwaterLayout } from '@/lib/fishing/freshwater-rows';
import {
  FRESHWATER_STATE_FILTERS,
  freshwaterHref,
  type FreshwaterStateFilter,
  type FreshwaterTab,
} from '@/lib/fishing/freshwater-states';

const SORT_OPTIONS: { id: FreshwaterSortToggle; label: string }[] = [
  { id: 'name', label: 'Name' },
  { id: 'status', label: 'Status' },
];

const TAB_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'rivers', label: 'Rivers' },
  { id: 'lakes', label: 'Lakes & ponds' },
  { id: 'stocking', label: 'Stocking' },
] as const;

export function FreshwaterFilterBar({
  state,
  tab,
  layout,
  kinds,
  query,
  kind,
  sortToggle,
  onQueryChange,
  onKindChange,
  onSortChange,
  resultShown,
  resultTotal,
}: {
  state: FreshwaterStateFilter;
  tab: FreshwaterTab;
  layout: FreshwaterLayout;
  kinds: string[];
  query: string;
  kind: string;
  sortToggle: FreshwaterSortToggle;
  onQueryChange: (value: string) => void;
  onKindChange: (value: string) => void;
  onSortChange: (value: FreshwaterSortToggle) => void;
  resultShown?: number;
  resultTotal?: number;
}) {
  const router = useRouter();
  const showKinds = showWaterTypeKindPills(tab, kinds.length);
  return (
    <UnifiedFilterBar
      query={query}
      onQueryChange={onQueryChange}
      searchPlaceholder="Water, county, species, or regs"
      shown={resultShown}
      total={resultTotal}
      countLabel={(shown, total) => {
        if (total == null) return `${shown.toLocaleString('en-US')} loaded`;
        const noun = total === 1 ? 'water matches' : 'waters match';
        return `${total.toLocaleString('en-US')} ${noun}${shown < total ? ` · ${shown.toLocaleString('en-US')} shown` : ''}`;
      }}
      groups={[
        {
          id: 'state',
          label: 'State',
          value: state,
          options: FRESHWATER_STATE_FILTERS.map((item) => ({ id: item.code, label: item.label })),
          onChange: (id) => router.push(freshwaterHref(id as FreshwaterStateFilter, tab, 'spots')),
        },
        {
          id: 'tab',
          label: 'Water',
          value: tab,
          options: TAB_OPTIONS.map((item) => ({ id: item.id, label: item.label })),
          onChange: (id) => router.push(freshwaterHref(state, id as FreshwaterTab, 'spots')),
        },
        ...(showKinds
          ? [{
              id: 'type',
              label: 'Type',
              value: kind,
              options: [{ id: 'all', label: 'All types' }, ...kinds.map((item) => ({ id: item, label: item }))],
              onChange: onKindChange,
            }]
          : []),
      ]}
    >
      {(layout === 'summary' || layout === 'River') ? (
        <div className="filter-pills-row">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sort">
            <span className="filter-pills-label">Sort</span>
            {SORT_OPTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={sortToggle === item.id}
                className={chipClass(sortToggle === item.id, 'min-h-10 shrink-0')}
                onClick={() => onSortChange(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </UnifiedFilterBar>
  );
}