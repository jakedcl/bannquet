import Link from 'next/link';
import type { ReactNode } from 'react';
import { ChevronIcon } from './Icons';
import { IconBadge } from '@/components/icons/Icon';
import { iconForHref } from '@/lib/icons/page-icons';

/** A list of rows split by thin lines. `bare` drops the box when it already sits in a Card. */
export function ListGroup({
  children,
  className = '',
  bare = false,
  'aria-label': label,
}: {
  children: ReactNode;
  className?: string;
  bare?: boolean;
  'aria-label'?: string;
}) {
  return (
    <ul aria-label={label} className={`ui-list min-w-0 ${bare ? '' : 'well'} ${className}`}>
      {children}
    </ul>
  );
}

export function ListRow({
  href,
  external = false,
  leading,
  title,
  subtitle,
  trailing,
  accessory,
  chevron,
  icon = true,
  className = '',
}: {
  href?: string;
  external?: boolean;
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  /** Something interactive after the row, e.g. a remove button. Stays outside the link. */
  accessory?: ReactNode;
  chevron?: boolean;
  /** Rows linking to a site page show its icon tile (`src/lib/icons/page-icons.ts`). False hides it. */
  icon?: boolean;
  className?: string;
}) {
  const badge = !leading && icon && href && !external ? iconForHref(href) : null;
  const showChevron = chevron ?? Boolean(href);
  const body = (
    <>
      {leading ? <span className="flex shrink-0 items-center">{leading}</span> : null}
      {badge ? <IconBadge name={badge} /> : null}
      <span className="min-w-0 flex-1">
        <span className="t-headline block truncate text-ink">{title}</span>
        {subtitle ? <span className="mt-0.5 block truncate text-caption text-ink-2">{subtitle}</span> : null}
      </span>
      {trailing ? <span className="shrink-0 text-right text-meta text-ink-2">{trailing}</span> : null}
      {showChevron ? <ChevronIcon className="h-3 w-2 shrink-0 text-brown-light" /> : null}
    </>
  );
  const rowClass = 'flex min-h-14 min-w-0 flex-1 items-center gap-2.5 px-3 py-2 no-underline';
  return (
    <li className={`flex min-w-0 items-center ${className}`}>
      {href ? (
        external ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className={`${rowClass} ui-row-press`}>{body}</a>
        ) : (
          <Link href={href} className={`${rowClass} ui-row-press`}>{body}</Link>
        )
      ) : (
        <div className={rowClass}>{body}</div>
      )}
      {accessory ? <span className="shrink-0 pr-3">{accessory}</span> : null}
    </li>
  );
}
