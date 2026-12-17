'use client';

import { useMemo, useState } from 'react';
import { UnifiedFilterBar } from '@/components/catalog/UnifiedFilterBar';
import { useFilterUrl } from '@/components/catalog/useFilterUrl';
import { DataTable, type DataColumn } from '@/components/ui/DataTable';
import type { BrowseFacet } from '@/components/ui/BrowseTable.types';

export type { BrowseFacet } from '@/components/ui/BrowseTable.types';

function BrowseTableBody<T>({
  rows,
  columns,
  rowKey,
  empty,
  defaultSort,
  placeholder,
  searchText,
  facets,
  collapsed,
  hideEmptyColumns,
  initialPicked,
  onRowClick,
  urlSync,
  urlPreserve,
}: {
  rows: T[];
  columns: DataColumn<T>[];
  rowKey: (row: T) => string;
  empty: string;
  defaultSort?: { id: string; dir: 'asc' | 'desc' };
  placeholder: string;
  searchText: (row: T) => string;
  facets: BrowseFacet<T>[];
  collapsed: boolean;
  hideEmptyColumns: boolean;
  initialPicked?: Record<string, string>;
  onRowClick?: (row: T) => void;
  urlSync: boolean;
  urlPreserve: string[];
}) {
  const facetIds = useMemo(() => facets.map((facet) => facet.id), [facets]);
  const filterUrl = useFilterUrl({
    keys: ['q', ...facetIds],
    preserve: urlPreserve,
    defaults: initialPicked,
  });
  const [localQuery, setLocalQuery] = useState('');
  const [localPicked, setLocalPicked] = useState<Record<string, string>>(initialPicked ?? {});

  const query = urlSync ? filterUrl.q : localQuery;
  const picked = urlSync ? filterUrl.picked : localPicked;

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

  const filtered = Boolean(query.trim() || Object.values(picked).some((value) => value !== 'all'));
  const emptyMessage = filtered ? 'Nothing matches.' : empty;

  return (
    <div className="table-stack">
      <UnifiedFilterBar
        query={query}
        onQueryChange={urlSync ? filterUrl.setQuery : setLocalQuery}
        searchPlaceholder={placeholder}
        shown={shown.length}
        total={rows.length}
        groups={groups.map((group) => ({
          id: group.facet.id,
          label: group.facet.label,
          value: picked[group.facet.id] ?? 'all',
          options: [{ id: 'all', label: 'All' }, ...group.options],
          onChange: (id) => {
            if (urlSync) filterUrl.setFacet(group.facet.id, id);
            else setLocalPicked((current) => ({ ...current, [group.facet.id]: id }));
          },
        }))}
        hasActiveFilters={urlSync ? filterUrl.hasActive : filtered}
        onReset={
          urlSync
            ? filterUrl.reset
            : () => {
                setLocalQuery('');
                setLocalPicked(initialPicked ?? {});
              }
        }
      />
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
  urlSync = false,
  urlPreserve = [],
}: {
  rows: T[];
  columns: DataColumn<T>[];
  rowKey: (row: T) => string;
  empty: string;
  defaultSort?: { id: string; dir: 'asc' | 'desc' };
  placeholder: string;
  searchText: (row: T) => string;
  facets?: BrowseFacet<T>[];
  collapsed?: boolean;
  hideEmptyColumns?: boolean;
  initialPicked?: Record<string, string>;
  onRowClick?: (row: T) => void;
  urlSync?: boolean;
  urlPreserve?: string[];
}) {
  return (
    <BrowseTableBody
      rows={rows}
      columns={columns}
      rowKey={rowKey}
      empty={empty}
      defaultSort={defaultSort}
      placeholder={placeholder}
      searchText={searchText}
      facets={facets}
      collapsed={collapsed}
      hideEmptyColumns={hideEmptyColumns}
      initialPicked={initialPicked}
      onRowClick={onRowClick}
      urlSync={urlSync}
      urlPreserve={urlPreserve}
    />
  );
}