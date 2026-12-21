import type { ReactNode } from 'react';

/**
 * The green title band at the top of a page: optional yellow eyebrow, the
 * page title in white caps, an optional subtitle and something on the right
 * (an avatar button, a primary action). Full width; `innerClassName` lines
 * the text up with the page column.
 */
export function PageHero({
  title,
  eyebrow,
  subtitle,
  trailing,
  titleBlock,
  innerClassName = 'max-w-3xl',
  layout = 'inline',
  photo = false,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  /** Replaces the default eyebrow + title + subtitle stack (e.g. home place picker in the hero). */
  titleBlock?: ReactNode;
  innerClassName?: string;
  layout?: 'inline' | 'split';
  /** Green-tinted mountain photo with a rounded bottom (Home, Weather hub). */
  photo?: boolean;
}) {
  const rowClass =
    layout === 'split'
      ? 'mx-auto flex w-full min-w-0 flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between'
      : 'mx-auto flex w-full min-w-0 items-center gap-3 px-4';
  return (
    <header className={`page-hero ${photo ? 'page-hero-photo' : ''}`}>
      <div className={`${rowClass} ${photo ? 'pb-7 pt-6' : 'py-3.5'} ${innerClassName}`}>
        <div className="min-w-0 flex-1">
          {titleBlock ?? (
            <>
              {eyebrow ? <p className="eyebrow mb-0.5 text-yellow">{eyebrow}</p> : null}
              <h1 className="page-hero-title">{title}</h1>
              {subtitle ? <p className="mt-1 text-meta text-on-dark/90">{subtitle}</p> : null}
            </>
          )}
        </div>
        {trailing ? <div className="shrink-0">{trailing}</div> : null}
      </div>
    </header>
  );
}
