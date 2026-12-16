'use client';

import { useMemo, useState } from 'react';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import { FilterPills } from '@/components/ui/FilterPills';
import { SearchBar } from '@/components/ui/SearchBar';
import { TableToolbar } from '@/components/ui/TableToolbar';

export type BrowseFacet<T> = {
  id: string;
  label: string;
  value: (row: T) => string | null;
  labelFor?: (id: string) => string;
};

export function BrowseTable<T>({
  rows,
  columns,
  rowKey,
  empty,
  defaultSort,
  placeholder,
  searchText,
  facets = [],
  collapsed = false,
  hideEmptyColumns = false,
  initialPicked,
  onRowClick,
}: {
  rows: T[];
  columns: DataColumn<T>[];
  rowKey: (row: T) => string;
  empty: string;
  defaultSort?: { id: string; dir: 'asc' | 'desc' };
  placeholder: string;
  searchText: (row: T) => string;
  facets?: BrowseFacet<T>[];
  /** Fold after the preview once search and filters have run on the full list. */
  collapsed?: boolean;
  /** Hide a column (other than the sticky first one) when none of the rows shown has a value in it. */
  hideEmptyColumns?: boolean;
  /** Filters already chosen when the table opens, by facet id (for a page that is a list pre-filtered, with a link to all of it). */
  initialPicked?: Record<string, string>;
  onRowClick?: (row: T) => void;
}) {
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Record<string, string>>(initialPicked ?? {});

  const groups = useMemo(() => facets.flatMap((facet) => {
    const ids = [...new Set(rows.map((row) => facet.value(row)).filter((id): id is string => Boolean(id)))].sort((a, b) => a.localeCompare(b));
    if (ids.length < 2) return [];
    return [{
      facet,
      options: ids.map((id) => ({ id, label: facet.labelFor?.(id) ?? id })),
    }];
  }), [rows, facets]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (needle && !searchText(row).toLowerCase().includes(needle)) return false;
      for (const group of groups) {
        const value = picked[group.facet.id] ?? 'all';
        if (value !== 'all' && group.facet.value(row) !== value) return false;
      }
      return true;
    });
  }, [rows, query, picked, groups, searchText]);

  const shownColumns = useMemo(
    () =>
      hideEmptyColumns
        ? columns.filter((column, index) => column.sticky || index === 0 || shown.some((row) => column.sortValue(row) != null))
        : columns,
    [columns, shown, hideEmptyColumns],
  );

  const filtered = query.trim() || Object.values(picked).some((value) => value !== 'all');
  const emptyMessage = filtered ? 'Nothing matches.' : empty;

  return (
    <div className="table-stack">
      <TableToolbar
        shown={shown.length}
        total={rows.length}
        search={
          <SearchBar value={query} onChange={setQuery} placeholder={placeholder} />
        }
      >
        {groups.map((group) => (
          <FilterPills
            key={group.facet.id}
            label={group.facet.label}
            value={picked[group.facet.id] ?? 'all'}
            options={[{ id: 'all', label: 'All' }, ...group.options]}
            onChange={(id) => setPicked((current) => ({ ...current, [group.facet.id]: id }))}
          />
        ))}
      </TableToolbar>
      <DataTable
        rows={shown}
        columns={shownColumns}
        rowKey={rowKey}
        empty={emptyMessage}
        defaultSort={defaultSort}
        collapsed={collapsed}
        onRowClick={onRowClick}
      />
    </div>
  );
}