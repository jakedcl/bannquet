'use client';

import type { ReactNode } from 'react';

export function formatTableCount(shown: number, total?: number): string {
  if (total != null && total !== shown) {
    return `${shown.toLocaleString('en-US')} of ${total.toLocaleString('en-US')}`;
  }
  if (shown === 0) return 'No results';
  if (shown === 1) return '1 result';
  return `${shown.toLocaleString('en-US')} results`;
}

/** Search, filters, and a result count on one cohesive toolbar. */
export function TableToolbar({
  search,
  children,
  shown,
  total,
  countLabel,
  action,
  className = '',
}: {
  search?: ReactNode;
  /** Filter pill rows or extra controls below the primary row. */
  children?: ReactNode;
  shown?: number;
  total?: number;
  countLabel?: (shown: number, total?: number) => string;
  /** A small control on the count's line, such as the phone Filters button. */
  action?: ReactNode;
  className?: string;
}) {
  const count =
    shown != null
      ? (countLabel ?? formatTableCount)(shown, total)
      : null;

  return (
    <div className={`table-toolbar ${className}`.trim()}>
      {search || count ? (
        <div className="table-toolbar-row">
          {search ? <div className="table-toolbar-search">{search}</div> : <div className="min-w-0 flex-1" />}
          {action}
          {count ? (
            <p className="table-toolbar-count" aria-live="polite">
              {count}
            </p>
          ) : null}
        </div>
      ) : null}
      {children ? <div className="table-toolbar-filters">{children}</div> : null}
    </div>
  );
}