'use client';

import { useId, useState, type ReactNode } from 'react';
import { buttonClass } from '@/components/hub/Button';
import { FilterPills } from '@/components/ui/FilterPills';
import { SearchBar } from '@/components/ui/SearchBar';
import { TableToolbar } from '@/components/ui/TableToolbar';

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
  // Two or more rows of filters push the list off a phone screen, so there they wait behind one button.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersId = useId();
  const foldsOnPhone = groups.length > 1;
  const activeGroups = groups.filter((group) => group.value !== 'all').length;

  const showReset = (hasActiveFilters ?? Boolean(query.trim() || groups.some((g) => g.value !== 'all'))) && onReset;

  return (
    <TableToolbar
      className={className}
      shown={shown}
      total={total}
      countLabel={countLabel}
      search={
        <SearchBar
          value={query}
          onChange={onQueryChange}
          placeholder={searchPlaceholder}
          label={searchLabel}
        />
      }
      action={
        foldsOnPhone ? (
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls={filtersId}
            className={`${buttonClass('gray', 'sm')} md:hidden`}
            onClick={() => setFiltersOpen((current) => !current)}
          >
            Filters{activeGroups > 0 ? ` (${activeGroups})` : ''}
          </button>
        ) : null
      }
    >
      {groups.length > 0 ? (
        <div id={filtersId} className={`table-toolbar-filters ${foldsOnPhone && !filtersOpen ? 'max-md:hidden' : ''}`}>
          {groups.map((group) => (
            <FilterPills
              key={group.id}
              label={group.label}
              value={group.value}
              options={group.options}
              onChange={group.onChange}
            />
          ))}
        </div>
      ) : null}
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