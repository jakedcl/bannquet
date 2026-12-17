'use client';

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Icon, type IconName } from '@/components/icons/Icon';
import { iconForHref } from '@/lib/icons/page-icons';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { buttonClass } from '@/components/hub/Button';
import { CloseIcon } from '@/components/hub/Icons';
import { searchSiteIndex, siteSearchMeta, type SiteSearchItem, type SiteSearchKind } from '@/lib/site-search';
import { useSiteSearchIndex } from './useSiteSearchIndex';

function SearchIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden="true">
      <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 104.227 9.027l2.873 2.873a.75.75 0 101.06-1.06l-2.873-2.874A5.5 5.5 0 009 3.5zM5 9a4 4 0 118 0 4 4 0 01-8 0z" clipRule="evenodd" />
    </svg>
  );
}

function subscribe() {
  return () => {};
}

type Variant = 'inline' | 'sheet';

/**
 * The search field with its result list. Arrow keys move through the results, Enter opens the highlighted one
 * (or the first), Esc clears the box and then closes it. Each result is a whole-row link at least 44px tall.
 */
function SearchCombo({ variant, onDone }: { variant: Variant; onDone: () => void }) {
  const router = useRouter();
  const { items, state, load } = useSiteSearchIndex();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [focused, setFocused] = useState(variant === 'sheet');
  const listId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(() => searchSiteIndex(items, query), [items, query]);
  const trimmed = query.trim();
  const showList = trimmed.length > 0 && (variant === 'sheet' || focused);
  const current = results[Math.min(active, Math.max(results.length - 1, 0))];

  useEffect(() => {
    if (variant === 'sheet') load();
  }, [variant, load]);

  useEffect(() => {
    if (variant !== 'inline' || !focused) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setFocused(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [variant, focused]);

  useEffect(() => {
    if (!showList) return;
    document.getElementById(`${listId}-${Math.min(active, results.length - 1)}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, showList, listId, results.length]);

  const open = (item: SiteSearchItem) => {
    router.push(item.h);
    setFocused(false);
    inputRef.current?.blur();
    onDone();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (results.length === 0) return;
      event.preventDefault();
      setFocused(true);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((value) => (Math.min(value, results.length - 1) + step + results.length) % results.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (current) open(current);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      if (query) {
        setQuery('');
        setActive(0);
      } else {
        setFocused(false);
        inputRef.current?.blur();
        onDone();
      }
    }
  };

  const listClass =
    variant === 'sheet'
      ? 'mt-3'
      : 'absolute right-0 top-full z-10 mt-2 max-h-[min(70dvh,28rem)] w-[min(26rem,calc(100vw-2rem))] overflow-y-auto rounded-panel border border-hairline bg-surface text-ink shadow-panel';

  return (
    <div ref={wrapRef} className={variant === 'inline' ? 'relative' : ''}>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label="Search Bannquet"
          aria-expanded={showList}
          aria-controls={showList && results.length > 0 ? listId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={showList && results.length > 0 ? `${listId}-${Math.min(active, results.length - 1)}` : undefined}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="search"
          placeholder={variant === 'sheet' ? 'Mountains, waters, stations, people…' : 'Search Bannquet'}
          value={query}
          autoFocus={variant === 'sheet'}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setFocused(true);
          }}
          onFocus={() => {
            setFocused(true);
            load();
          }}
          onKeyDown={onKeyDown}
          className={`!min-h-11 w-full !pl-9 ${variant === 'inline' ? 'md:!w-56 lg:!w-64' : ''}`}
        />
      </div>
      <div className={showList ? listClass : 'hidden'}>
        {showList ? (
          results.length > 0 ? (
            <ul id={listId} role="listbox" aria-label="Search results" className="ui-list">
              {results.map((item, index) => {
                const on = index === Math.min(active, results.length - 1);
                return (
                  <li
                    key={`${item.k}:${item.h}:${item.t}`}
                    id={`${listId}-${index}`}
                    role="option"
                    aria-selected={on}
                    className={on ? 'bg-yellow-soft' : ''}
                    onMouseMove={() => setActive(index)}
                  >
                    <Link
                      href={item.h}
                      tabIndex={-1}
                      onClick={() => {
                        setFocused(false);
                        onDone();
                      }}
                      className="ui-row-press flex min-h-11 items-center gap-2.5 px-3 py-2 no-underline"
                    >
                      <Icon name={searchIcon(item)} className="h-5 w-5 shrink-0 text-brand" />
                      <span className="flex min-w-0 flex-col justify-center">
                        <span className="font-bold text-ink [overflow-wrap:anywhere]">{item.t}</span>
                        <span className="text-caption text-ink-2 [overflow-wrap:anywhere]">{siteSearchMeta(item)}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : state === 'loading' || state === 'idle' ? (
            <p className="px-3 py-3 text-caption text-ink-2">Searching…</p>
          ) : (
            <p className="px-3 py-3 text-caption text-ink-2">
              {state === 'error' ? 'The full search did not load. Menu pages still work; try again in a minute.' : 'No matches.'}
            </p>
          )
        ) : null}
      </div>
      {showList && results.length > 0 && state === 'loading' ? (
        <p className="sr-only" aria-live="polite">More results are loading.</p>
      ) : null}
    </div>
  );
}

/** Phone: a 44px button that opens a full-screen search sheet. */
function PhoneSearch() {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const close = () => setOpenOn(null);

  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpenOn(pathname)}
        aria-label="Search"
        aria-expanded={open}
        className="ui-press flex h-11 w-11 items-center justify-center rounded-control text-on-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow"
      >
        <SearchIcon className="h-6 w-6" />
      </button>
      {open && ready
        ? createPortal(
            <div className="hub-bar fixed inset-0 z-[100] flex flex-col bg-page" role="dialog" aria-modal="true" aria-label="Search Bannquet">
              <div className="page-hero flex items-center gap-3 px-4 py-3.5">
                <h2 className="page-hero-title min-w-0 flex-1">Search</h2>
                <button type="button" onClick={close} aria-label="Close search" className={buttonClass('gray', 'icon')}>
                  <CloseIcon className="h-4 w-4" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] pt-4">
                <SearchCombo variant="sheet" onDone={close} />
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

/** Site search in the header (deprecated) or hamburger menu. */
export function SiteSearch({
  variant = 'header',
  onNavigate,
}: {
  variant?: 'header' | 'menu';
  onNavigate?: () => void;
} = {}) {
  const pathname = usePathname();
  const done = onNavigate ?? (() => {});
  if (variant === 'menu') {
    return <SearchCombo key={pathname} variant="sheet" onDone={done} />;
  }
  return (
    <>
      <div className="hidden md:block">
        {/* Keyed by page so a result you pick leaves a fresh, closed box behind. */}
        <SearchCombo key={pathname} variant="inline" onDone={done} />
      </div>
      <div className="md:hidden">
        <PhoneSearch />
      </div>
    </>
  );
}

const SEARCH_KIND_ICONS: Record<SiteSearchKind, IconName> = {
  mountain: 'mountain',
  station: 'station',
  webcam: 'webcam',
  river: 'water',
  saltwater: 'tide',
  pin: 'pin',
  route: 'route',
  member: 'profile',
  page: 'sources',
};

/** A page result uses its own page's icon; every other kind has one. */
function searchIcon(item: SiteSearchItem): IconName {
  if (item.k === 'page') return iconForHref(item.h) ?? 'sources';
  return SEARCH_KIND_ICONS[item.k];
}
