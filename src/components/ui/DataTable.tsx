'use client';

import { useState, type ReactNode } from 'react';
import { buttonClass } from '@/components/hub/Button';

/** Rows shown before "See all" on an embedded table. */
export const TABLE_PREVIEW = 8;

/** Rows a long table starts with; the rest come with "Show more" or "Show all". */
export const TABLE_PAGE = 50;

export type SortValue = string | number | null;

export type DataColumn<T> = {
  id: string;
  header: string;
  /** Phone-only header. Sorting still uses `id` and `sortValue`. */
  shortHeader?: string;
  align?: 'left' | 'right';
  /** When true (or align is right), cells use tabular numerals. */
  numeric?: boolean;
  /** Shown on hover over the header: what the column means and where it differs by source. */
  hint?: string;
  sticky?: boolean;
  /** Allow wrapped content on narrow screens (default cells use nowrap). */
  wrap?: boolean;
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
  const [limit, setLimit] = useState(TABLE_PAGE);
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

  if (ordered.length === 0) {
    return (
      <div className="data-table-card">
        <p className="data-table-empty" role="status">
          {empty}
        </p>
      </div>
    );
  }

  const canFold = collapsed && ordered.length > TABLE_PREVIEW;
  // Do not make people press a button for a handful of leftover rows.
  const canPage = !collapsed && ordered.length > limit + 10;
  const visible = canFold && !open ? ordered.slice(0, TABLE_PREVIEW) : canPage ? ordered.slice(0, limit) : ordered;

  return (
    <div>
      <div className="data-table-card">
        <div className="data-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                {columns.map((column) => {
                  const active = sort?.id === column.id;
                  const sticky = column.sticky || column === columns[0];
                  return (
                    <th
                      key={column.id}
                      scope="col"
                      aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                      className={sticky ? 'data-table-sticky cell-primary' : ''}
                    >
                      <button
                        type="button"
                        data-active={active ? 'true' : 'false'}
                        data-dir={active ? sort.dir : undefined}
                        onClick={() => setSort((current) => (
                          current?.id === column.id && current.dir === 'asc'
                            ? { id: column.id, dir: 'desc' }
                            : { id: column.id, dir: 'asc' }
                        ))}
                        title={column.hint}
                        className={`data-table-sort ${column.align === 'right' ? 'data-table-sort-end' : ''}`}
                      >
                        {column.shortHeader ? (
                          <>
                            <span className="md:hidden">{column.shortHeader}</span>
                            <span className="hidden md:inline">{column.header}</span>
                          </>
                        ) : (
                          <span>{column.header}</span>
                        )}
                        <span className="data-table-sort-glyph" aria-hidden="true">
                          <span />
                          <span />
                        </span>
                        {active ? <span className="sr-only">{sort.dir === 'asc' ? ', sorted ascending' : ', sorted descending'}</span> : null}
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
      </div>
      {canFold ? (
        <p className="data-table-footer">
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
      {canPage ? (
        <div className="data-table-footer data-table-more">
          <p className="tabular-nums text-ink-2" aria-live="polite">
            Showing {limit.toLocaleString('en-US')} of {ordered.length.toLocaleString('en-US')}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonClass('gray', 'sm')} onClick={() => setLimit((current) => current + TABLE_PAGE)}>
              Show {TABLE_PAGE} more
            </button>
            <button type="button" className={buttonClass('plain', 'sm')} onClick={() => setLimit(ordered.length)}>
              Show all
            </button>
          </div>
        </div>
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
        className={reveal ? 'row-in' : ''}
        data-clickable={clickable ? 'true' : undefined}
        onClick={onClick ? (event) => {
          const target = event.target as HTMLElement;
          if (target.closest('a, button, input, form, select, textarea, label')) return;
          onClick();
        } : undefined}
      >
        {columns.map((column) => {
          const sticky = column.sticky || column === columns[0];
          const numeric = column.numeric || column.align === 'right';
          return (
            <td
              key={column.id}
              className={`${sticky ? 'data-table-sticky cell-primary' : ''} ${column.wrap ? 'cell-wrap' : ''} ${numeric ? 'data-table-num' : ''} ${column.align === 'right' && !numeric ? 'text-right' : ''}`}
            >
              {column.cell(row)}
            </td>
          );
        })}
      </tr>
      {extra ? (
        <tr className="data-table-extra">
          <td colSpan={columns.length}>{extra}</td>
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