'use client';

import { SearchBar } from '@/components/ui/SearchBar';
import { TableToolbar } from '@/components/ui/TableToolbar';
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
  resultShown,
  resultTotal,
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
  resultShown?: number;
  resultTotal?: number;
}) {
  const showKinds = showWaterTypeKindPills(tab, kinds.length);
  return (
    <TableToolbar
      shown={resultShown}
      total={resultTotal}
      countLabel={(shown, total) => {
        if (total == null) return `${shown.toLocaleString('en-US')} loaded`;
        const noun = total === 1 ? 'water matches' : 'waters match';
        return `${total.toLocaleString('en-US')} ${noun}${shown < total ? ` · ${shown.toLocaleString('en-US')} shown` : ''}`;
      }}
      search={
        <SearchBar
          value={query}
          onChange={onQueryChange}
          placeholder="Water, county, species, or regs"
        />
      }
    >
      <div className="filter-pills-row">
        {showKinds ? (
          <label className="flex min-h-10 shrink-0 items-center gap-2 text-sm font-bold">
            <span className="filter-pills-label">Type</span>
            <select
              className="min-h-10 max-w-[14rem] rounded-sm border border-hairline bg-white px-3 text-sm font-bold"
              value={kind}
              onChange={(event) => onKindChange(event.target.value)}
            >
              <option value="all">All types</option>
              {kinds.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {(layout === 'summary' || layout === 'River') ? (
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
        ) : null}
      </div>
    </TableToolbar>
  );
}