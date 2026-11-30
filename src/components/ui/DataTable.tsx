'use client';

import { useState, type ReactNode } from 'react';

/** Rows shown before "See all" on an embedded table. */
export const TABLE_PREVIEW = 8;

export type SortValue = string | number | null;

export type DataColumn<T> = {
  id: string;
  header: string;
  /** Phone-only header. Sorting still uses `id` and `sortValue`. */
  shortHeader?: string;
  align?: 'left' | 'right';
  /** Shown on hover over the header: what the column means and where it differs by source. */
  hint?: string;
  sticky?: boolean;
  sortValue: (row: T) => SortValue;
  cell: (row: T) => ReactNode;
};

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  empty,
  defaultSort,
  onRowClick,
  expanded,
  collapsed = false,
}: {
  rows: T[];
  columns: DataColumn<T>[];
  rowKey: (row: T) => string;
  empty: string;
  defaultSort?: { id: string; dir: 'asc' | 'desc' };
  onRowClick?: (row: T) => void;
  expanded?: (row: T) => ReactNode | null;
  /** Show the first rows, then "See all (N)" / "Show less". Sort still uses every row. */
  collapsed?: boolean;
}) {
  const [sort, setSort] = useState(defaultSort ?? null);
  const [open, setOpen] = useState(false);
  const sortSig = sort ? `${sort.id}:${sort.dir}` : '';
  const [pinned, setPinned] = useState<{ sig: string; keys: string[] } | null>(null);
  // Counter edits change sort values. Keep the loaded order until the user picks a sort.
  const hold = pinned !== null && pinned.sig === sortSig && !(pinned.keys.length === 0 && rows.length > 0);
  let keys: string[];
  if (hold && pinned) {
    keys = pinned.keys;
  } else {
    keys = sortedKeys(rows, columns, sort, rowKey);
    setPinned({ sig: sortSig, keys });
  }
  const ordered = arrange(rows, keys, rowKey);

  if (ordered.length === 0) return <p className="text-sm">{empty}</p>;

  const canFold = collapsed && ordered.length > TABLE_PREVIEW;
  const visible = canFold && !open ? ordered.slice(0, TABLE_PREVIEW) : ordered;

  return (
    <div>
    <div className="well overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm max-md:[&_a]:font-normal max-md:[&_a]:text-brown max-md:[&_a]:no-underline md:min-w-[36rem]">
        <thead className="bg-surface-gray text-tag uppercase tracking-label">
          <tr>
            {columns.map((column) => {
              const active = sort?.id === column.id;
              return (
                <th
                  key={column.id}
                  aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  className={`border-b-2 border-rule px-0 py-0 font-bold ${
                    column.sticky || column === columns[0]
                      ? 'cell-primary sticky left-0 z-20 bg-surface-gray max-md:shadow-[1px_0_0_var(--color-hairline)]'
                      : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSort((current) => (
                      current?.id === column.id && current.dir === 'asc'
                        ? { id: column.id, dir: 'desc' }
                        : { id: column.id, dir: 'asc' }
                    ))}
                    title={column.hint}
                    className={`flex min-h-11 w-full items-center gap-1 whitespace-nowrap px-2 font-bold uppercase md:px-3 ${column.align === 'right' ? 'justify-end' : 'justify-start'}`}
                  >
                    {column.shortHeader ? (
                      <>
                        <span className="md:hidden">{column.shortHeader}</span>
                        <span className="hidden md:inline">{column.header}</span>
                      </>
                    ) : (
                      <span>{column.header}</span>
                    )}
                    {active ? <span aria-hidden="true">{sort.dir === 'asc' ? '↑' : '↓'}</span> : null}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {visible.map((row, index) => {
            const key = rowKey(row);
            const extra = expanded?.(row) ?? null;
            return (
              <Row
                key={key}
                row={row}
                columns={columns}
                clickable={Boolean(onRowClick)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                extra={extra}
                reveal={Boolean(canFold && open && index >= TABLE_PREVIEW)}
              />
            );
          })}
        </tbody>
      </table>
    </div>
    {canFold ? (
      <p className="mt-3 text-sm">
        <button
          type="button"
          className="inline-flex min-h-11 items-center font-bold underline"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
        >
          {open ? 'Show less' : `See all (${ordered.length})`}
        </button>
      </p>
    ) : null}
    </div>
  );
}

function Row<T>({
  row,
  columns,
  clickable,
  onClick,
  extra,
  reveal = false,
}: {
  row: T;
  columns: DataColumn<T>[];
  clickable: boolean;
  onClick?: () => void;
  extra: ReactNode | null;
  reveal?: boolean;
}) {
  return (
    <>
      <tr
        className={`group ${reveal ? 'row-in' : ''} ${clickable ? 'cursor-pointer' : ''}`}
        onClick={onClick ? (event) => {
          const target = event.target as HTMLElement;
          if (target.closest('a, button, input, form, select, textarea, label')) return;
          onClick();
        } : undefined}
      >
        {columns.map((column) => (
          <td
            key={column.id}
            className={`border-b border-hairline px-3 py-2.5 align-middle max-md:px-2 max-md:leading-5 ${column.align === 'right' ? 'text-right' : ''} ${
              column.sticky || column === columns[0]
                ? 'cell-primary sticky left-0 z-10 bg-white group-hover:bg-surface-gray max-md:shadow-[1px_0_0_var(--color-hairline)]'
                : 'group-hover:bg-surface-gray/70 max-md:whitespace-nowrap'
            }`}
          >
            {column.cell(row)}
          </td>
        ))}
      </tr>
      {extra ? (
        <tr>
          <td colSpan={columns.length} className="border-b border-hairline bg-surface-cream px-3 py-3 max-md:px-2 max-md:py-2">
            {extra}
          </td>
        </tr>
      ) : null}
    </>
  );
}

function sortedKeys<T>(
  rows: T[],
  columns: DataColumn<T>[],
  sort: { id: string; dir: 'asc' | 'desc' } | null,
  rowKey: (row: T) => string,
): string[] {
  if (!sort) return rows.map(rowKey);
  const column = columns.find((item) => item.id === sort.id);
  if (!column) return rows.map(rowKey);
  const dir = sort.dir === 'asc' ? 1 : -1;
  return [...rows]
    .sort((a, b) => {
      const x = column.sortValue(a);
      const y = column.sortValue(b);
      // A blank sorts last in either direction, so a sparse column never buries the rows that have a value.
      if (x == null || y == null) return compare(x, y);
      return dir * compare(x, y);
    })
    .map(rowKey);
}

function arrange<T>(rows: T[], keys: string[], rowKey: (row: T) => string): T[] {
  const byKey = new Map(rows.map((row) => [rowKey(row), row]));
  const ordered: T[] = [];
  const seen = new Set<string>();
  for (const key of keys) {
    const row = byKey.get(key);
    if (!row || seen.has(key)) continue;
    ordered.push(row);
    seen.add(key);
  }
  for (const row of rows) {
    const key = rowKey(row);
    if (seen.has(key)) continue;
    ordered.push(row);
    seen.add(key);
  }
  return ordered;
}

function compare(a: SortValue, b: SortValue): number {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), undefined, { sensitivity: 'base', numeric: true });
}
