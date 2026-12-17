'use client';

import type { ReactNode } from 'react';
import { buttonClass } from '@/components/hub/Button';
import { FilterPills } from '@/components/ui/FilterPills';
import { SearchBar } from '@/components/ui/SearchBar';
import { TableToolbar, formatTableCount } from '@/components/ui/TableToolbar';

export type UnifiedFilterGroup = {
  id: string;
  label: string;
  value: string;
  options: Array<{ id: string; label: string }>;
  onChange: (id: string) => void;
};

/**
 * One search + pill filter bar used across catalog browse pages.
 * Pair with `useFilterUrl` for query-param sync.
 */
export function UnifiedFilterBar({
  query,
  onQueryChange,
  searchPlaceholder,
  searchLabel = 'Search',
  groups = [],
  shown,
  total,
  countLabel,
  onReset,
  hasActiveFilters,
  className = '',
  children,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  searchPlaceholder: string;
  searchLabel?: string;
  groups?: UnifiedFilterGroup[];
  shown?: number;
  total?: number;
  countLabel?: (shown: number, total?: number) => string;
  onReset?: () => void;
  hasActiveFilters?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const count =
    shown != null ? (countLabel ?? formatTableCount)(shown, total) : null;

  const showReset = (hasActiveFilters ?? Boolean(query.trim() || groups.some((g) => g.value !== 'all'))) && onReset;

  return (
    <TableToolbar
      className={className}
      shown={shown}
      total={total}
      countLabel={countLabel}
      search={
        <div className="flex min-w-0 flex-1 items-stretch gap-2">
          <SearchBar
            value={query}
            onChange={onQueryChange}
            placeholder={searchPlaceholder}
            label={searchLabel}
          />
          {query.trim() ? (
            <button
              type="button"
              className={`${buttonClass('plain', 'sm')} shrink-0 self-center`}
              onClick={() => onQueryChange('')}
            >
              Clear
            </button>
          ) : null}
        </div>
      }
    >
      {groups.map((group) => (
        <FilterPills
          key={group.id}
          label={group.label}
          value={group.value}
          options={group.options}
          onChange={group.onChange}
        />
      ))}
      {children}
      {showReset ? (
        <div className="filter-pills-row">
          <button type="button" className={buttonClass('plain', 'sm')} onClick={onReset}>
            Reset filters
          </button>
        </div>
      ) : null}
    </TableToolbar>
  );
}