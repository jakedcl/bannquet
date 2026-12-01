'use client';

import { FilterPills } from '@/components/ui/FilterPills';
import { SearchBar } from '@/components/ui/SearchBar';
import { chipClass } from '@/components/hub/Button';
import {
  showWaterTypeKindPills,
  type FreshwaterSortToggle,
} from '@/lib/fishing/freshwater-filter-ui';
import type { FreshwaterLayout } from '@/lib/fishing/freshwater-rows';
import type { FreshwaterTab } from '@/lib/fishing/freshwater-states';

const SORT_OPTIONS: { id: FreshwaterSortToggle; label: string }[] = [
  { id: 'name', label: 'Name' },
  { id: 'status', label: 'Status' },
];

export function FreshwaterFilterBar({
  tab,
  layout,
  kinds,
  query,
  kind,
  sortToggle,
  onQueryChange,
  onKindChange,
  onSortChange,
}: {
  tab: FreshwaterTab;
  layout: FreshwaterLayout;
  kinds: string[];
  query: string;
  kind: string;
  sortToggle: FreshwaterSortToggle;
  onQueryChange: (value: string) => void;
  onKindChange: (value: string) => void;
  onSortChange: (value: FreshwaterSortToggle) => void;
}) {
  const showKinds = showWaterTypeKindPills(tab, kinds.length);
  return (
    <div className="space-y-3">
      <SearchBar
        value={query}
        onChange={onQueryChange}
        placeholder="Water, county, species, or regs"
      />
      <div className="flex flex-wrap items-center gap-2">
        {showKinds ? (
          <FilterPills
            label="Type"
            value={kind}
            options={[{ id: 'all', label: 'All types' }, ...kinds.map((item) => ({ id: item, label: item }))]}
            onChange={onKindChange}
          />
        ) : null}
        {(layout === 'summary' || layout === 'River') ? (
        <div className="flex gap-2" role="group" aria-label="Sort">
          {SORT_OPTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={sortToggle === item.id}
              className={chipClass(sortToggle === item.id, 'min-h-10')}
              onClick={() => onSortChange(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        ) : null}
      </div>
    </div>
  );
}
