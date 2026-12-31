'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { conditionsTabHref } from '@/lib/conditions/hub-paths';
import {
  HOME_PLACE_COOKIE,
  HOME_PLACE_COOKIE_MAX_AGE_SEC,
  homePlaceHref,
} from '@/lib/conditions/home-place-paths';
import { canonicalPlaceId, placeHref } from '@/lib/mountain-weather/slugs';
import type { MountainPlaceTabId } from '@/lib/mountain-weather/mountain-place-tabs';
import {
  pickerPlaceId,
  searchPickerPlaces,
  suggestPickerPlaces,
  type PickerKindFilter,
  type PickerPlace,
} from '@/lib/conditions/home-place-selector-filter';
import type { PlaceKind } from '@/lib/places-directory';
import { useCommandSearch } from '@/components/search/CommandSearchContext';
import { Icon } from '@/components/icons/Icon';
import { buttonClass } from '@/components/hub/Button';
import { ChevronIcon, CloseIcon } from '@/components/hub/Icons';

const PIN_KEY = 'bannquet_home_place_pins';
const RECENT_KEY = 'bannquet_home_place_recent';
const MAX_RECENT = 8;

/** Applied to `header.page-hero` while the hero variant picker is open (stacking fix). */
export const HOME_PLACE_HERO_PICKER_OPEN_CLASS = 'page-hero--place-picker-open';

export function shouldDismissPlacePicker(
  root: { contains(node: unknown): boolean } | null,
  target: unknown,
): boolean {
  if (!root || target == null) return false;
  return !root.contains(target);
}

export type HomePlaceSelectorRow = PickerPlace & {
  href: string;
  elevationFt: number | null;
};

export type HomePlaceSelectorCurrent = {
  slug: string;
  name: string;
  badge: string;
};

function createStorageListStore(key: string) {
  const listeners = new Set<() => void>();
  let cached: string[] = [];
  let cachedRaw = '[]';
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot() {
      const next = readStringList(key);
      const raw = JSON.stringify(next);
      if (raw !== cachedRaw) {
        cachedRaw = raw;
        cached = next;
      }
      return cached;
    },
    set(ids: string[]) {
      writeStringList(key, ids);
      listeners.forEach((listener) => listener());
    },
  };
}

const pinStore = createStorageListStore(PIN_KEY);
const recentStore = createStorageListStore(RECENT_KEY);
const EMPTY_STORAGE_LIST: string[] = [];

function useStorageList(store: ReturnType<typeof createStorageListStore>) {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, () => EMPTY_STORAGE_LIST);
}

function kindLabel(kind: PlaceKind): string {
  if (kind === 'mountain') return 'Mountain';
  if (kind === 'freshwater') return 'Freshwater';
  return 'Saltwater';
}

function readStringList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

function writeStringList(key: string, ids: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    /* quota */
  }
}

export type PlaceHeroLinkMode = 'home' | 'place';

/** Client-built mountain row href (serializable props only from the server). */
export function placeHeroMountainHref(
  slug: string,
  mode: PlaceHeroLinkMode,
  tab: MountainPlaceTabId,
): string {
  if (mode === 'home') return homePlaceHref(slug, tab);
  const path = placeHref(slug);
  return tab === 'forecast' ? path : `${path}?tab=${tab}`;
}

/** "Adirondacks, NY · 5,344 ft". The icon already says what kind of place it is. */
function rowDetail(row: HomePlaceSelectorRow): string {
  const where = row.sectionTitle ? `${row.sectionTitle}, ${row.state.toUpperCase()}` : row.stateName;
  return row.elevationFt != null ? `${where} · ${row.elevationFt.toLocaleString('en-US')} ft` : where;
}

function writeHomePlaceCookie(slug: string) {
  const value = encodeURIComponent(slug);
  document.cookie = `${HOME_PLACE_COOKIE}=${value}; path=/; max-age=${HOME_PLACE_COOKIE_MAX_AGE_SEC}; samesite=lax`;
}

export type HomePlaceSelectorVariant = 'bar' | 'hero' | 'nav';

export type HomePlaceSelectorStatus = 'loading' | 'ready' | 'error';

const NO_CURRENT: HomePlaceSelectorCurrent = { slug: '', name: '', badge: '' };

/** Compact location bar with searchable curated places, pins, and recents. */
export function HomePlaceSelector(props: {
  /** The place on the page. Left out in the top bar. */
  current?: HomePlaceSelectorCurrent;
  places: HomePlaceSelectorRow[];
  /** For lists fetched after the page loads. */
  status?: HomePlaceSelectorStatus;
  onOpen?: () => void;
  /** `hero` — title + picker live in the forecast overview; `bar` — standalone cream card; `nav` — a search field in the top bar. */
  variant?: HomePlaceSelectorVariant;
  /** `home` → `/?place=`; `place` → `/places/[slug]` (default `home`). */
  placeLinkMode?: PlaceHeroLinkMode;
  /** Tab preserved when switching mountains (default `forecast`). */
  activeTab?: MountainPlaceTabId;
}) {
  const searchParams = useSearchParams();
  const searchKey = searchParams.toString();
  const current = props.current ?? NO_CURRENT;
  return (
    <HomePlaceSelectorBody
      key={`${current.slug}:${searchKey}`}
      {...props}
      current={current}
      status={props.status ?? 'ready'}
      variant={props.variant ?? 'bar'}
      placeLinkMode={props.placeLinkMode ?? 'home'}
      activeTab={props.activeTab ?? 'forecast'}
      placeFromUrl={searchParams.get('place')}
    />
  );
}

function HomePlaceSelectorBody({
  current,
  places,
  status,
  onOpen,
  placeFromUrl,
  variant,
  placeLinkMode,
  activeTab,
}: {
  current: HomePlaceSelectorCurrent;
  places: HomePlaceSelectorRow[];
  status: HomePlaceSelectorStatus;
  onOpen?: () => void;
  placeFromUrl: string | null;
  variant: HomePlaceSelectorVariant;
  placeLinkMode: PlaceHeroLinkMode;
  activeTab: MountainPlaceTabId;
}) {
  const router = useRouter();
  const { setOpen: setSiteSearchOpen } = useCommandSearch();
  const dialogId = useId();
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<PickerKindFilter>('all');
  /** Highlighted row. -1 until someone types or uses the arrow keys. */
  const [active, setActive] = useState(-1);
  const pinned = useStorageList(pinStore);
  const recent = useStorageList(recentStore);
  /** Pins and recents as they were on opening, so starring a row does not move it. */
  const [opened, setOpened] = useState({ pinned: EMPTY_STORAGE_LIST, recent: EMPTY_STORAGE_LIST });

  useEffect(() => {
    if (!placeFromUrl) return;
    const slug = canonicalPlaceId(placeFromUrl);
    if (slug === current.slug) writeHomePlaceCookie(slug);
  }, [placeFromUrl, current.slug]);

  useEffect(() => {
    if (variant !== 'hero') return;
    const header = rootRef.current?.closest('header.page-hero');
    if (!header) return;
    if (open) header.classList.add(HOME_PLACE_HERO_PICKER_OPEN_CLASS);
    else header.classList.remove(HOME_PLACE_HERO_PICKER_OPEN_CLASS);
    return () => header.classList.remove(HOME_PLACE_HERO_PICKER_OPEN_CLASS);
  }, [open, variant]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (shouldDismissPlacePicker(rootRef.current, event.target)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    // On a phone the keyboard would cover the suggestions, so it waits for a tap on the field.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) inputRef.current?.focus();
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const searching = query.trim().length > 0;
  const matches = useMemo(
    () => searchPickerPlaces(places, { query, kind: kindFilter }),
    [places, query, kindFilter],
  );
  const sections = useMemo(
    () => suggestPickerPlaces(places, { ...opened, kind: kindFilter, currentId: current.slug }),
    [places, opened, kindFilter, current.slug],
  );
  const matchesInOtherKinds = useMemo(
    () =>
      searching && matches.length === 0 && kindFilter !== 'all'
        ? searchPickerPlaces(places, { query, kind: 'all' }).length
        : 0,
    [searching, matches, kindFilter, places, query],
  );

  const visibleRows = searching ? matches.map((match) => match.row) : sections.flatMap((section) => section.rows);
  const optionId = (index: number) => `${listboxId}-${index}`;

  const togglePin = (row: HomePlaceSelectorRow) => {
    const id = pickerPlaceId(row);
    pinStore.set(pinned.includes(id) ? pinned.filter((item) => item !== id) : [id, ...pinned]);
  };

  const showResultsFor = (nextQuery: string, nextKind: PickerKindFilter) => {
    setQuery(nextQuery);
    setKindFilter(nextKind);
    setActive(nextQuery.trim() ? 0 : -1);
    listRef.current?.scrollTo({ top: 0 });
  };

  /** Top bar field: opens on focus, click or typing, and keeps what is typed. */
  const openFromField = () => {
    if (open) return;
    onOpen?.();
    setOpened({ pinned, recent });
    setOpen(true);
  };

  const toggleOpen = () => {
    if (!open) {
      onOpen?.();
      setQuery('');
      setKindFilter('all');
      setActive(-1);
      setOpened({ pinned, recent });
    }
    setOpen(!open);
  };

  const closeList = () => setOpen(false);

  const onPick = (row: HomePlaceSelectorRow) => {
    closeList();
    const id = pickerPlaceId(row);
    recentStore.set([id, ...recent.filter((item) => item !== id)].slice(0, MAX_RECENT));
    if (row.mountainSlug) writeHomePlaceCookie(row.mountainSlug);
  };

  const onInputKeyDown = (event: React.KeyboardEvent) => {
    if (event.nativeEvent.isComposing || !open || visibleRows.length === 0) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const last = visibleRows.length - 1;
      const next = event.key === 'ArrowDown' ? (active >= last ? 0 : active + 1) : active <= 0 ? last : active - 1;
      setActive(next);
      document.getElementById(optionId(next))?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
      const row = visibleRows[active];
      if (!row) return;
      event.preventDefault();
      onPick(row);
      router.push(rowPickHref(row, placeLinkMode, activeTab));
    }
  };

  const renderRow = (row: HomePlaceSelectorRow, index: number, via: string | null = null) => (
    <PlaceRow
      key={pickerPlaceId(row)}
      id={optionId(index)}
      row={row}
      via={via}
      href={rowPickHref(row, placeLinkMode, activeTab)}
      active={index === active}
      pinned={pinned.includes(pickerPlaceId(row))}
      current={row.mountainSlug === current.slug}
      onHover={() => setActive(index)}
      onPin={togglePin}
      onPick={onPick}
    />
  );
  const sectionStarts = sections.map((_, index) =>
    sections.slice(0, index).reduce((total, section) => total + section.rows.length, 0),
  );

  const searchField = (
    <div className="relative">
      <Icon
        name="search"
        className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-3"
      />
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label="Search places"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={visibleRows[active] ? optionId(active) : undefined}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
        value={query}
        onFocus={variant === 'nav' ? openFromField : undefined}
        onClick={variant === 'nav' ? openFromField : undefined}
        onChange={(event) => {
          if (variant === 'nav') openFromField();
          showResultsFor(event.target.value, kindFilter);
        }}
        onKeyDown={onInputKeyDown}
        placeholder={variant === 'nav' ? 'Search places' : 'Search mountains, rivers, coast…'}
        className="field w-full !pl-10 !pr-11"
      />
      {query ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            showResultsFor('', kindFilter);
            inputRef.current?.focus();
          }}
          className="ui-press absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-control text-ink-2"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );

  const shellClass =
    variant === 'hero'
      ? `relative ${open ? 'z-40' : 'z-20'}`
      : 'relative z-20';

  const popoverClass = `absolute left-0 right-0 z-50 flex max-h-[min(70dvh,36rem)] flex-col overflow-hidden rounded-panel border-2 border-brand-dark/15 bg-page text-ink shadow-bar sm:w-[36rem] ${variant === 'nav' ? 'sm:left-auto' : 'sm:right-auto'} ${
    variant === 'bar' ? 'top-[calc(100%+0.35rem)]' : 'top-[calc(100%+0.5rem)]'
  }`;

  return (
    <div
      ref={rootRef}
      className={shellClass}
      onBlur={
        variant === 'nav'
          ? (event) => {
              if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
            }
          : undefined
      }
    >
      {variant === 'nav' ? (
        searchField
      ) : variant === 'hero' ? (
        <>
          <p className="eyebrow mb-0.5 text-yellow">{current.badge}</p>
          <div className="flex items-start gap-1">
            <h1 className="page-hero-title m-0 min-w-0 flex-1">
              <button
                ref={triggerRef}
                type="button"
                aria-expanded={open}
                aria-controls={dialogId}
                aria-label={`${current.name}. Choose a different place`}
                onClick={toggleOpen}
                className="home-place-hero-trigger ui-press flex w-full min-w-0 items-center gap-2 rounded-control py-0.5 pr-1 text-left text-on-dark sm:-ml-2 sm:w-fit sm:max-w-full sm:pl-2"
              >
                <span className="min-w-0 flex-1 text-balance sm:flex-none max-[360px]:text-2xl">{current.name}</span>
                <span
                  aria-hidden
                  className="inline-flex min-h-9 shrink-0 items-center gap-1.5 self-center rounded-control border border-hairline bg-surface px-2.5 text-caption font-bold tracking-normal text-ink"
                >
                  Change
                  <ChevronIcon className={`h-3 w-3 transition-transform ${open ? '-rotate-90' : 'rotate-90'}`} />
                </span>
              </button>
            </h1>
          </div>
        </>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={open}
          aria-controls={dialogId}
          onClick={toggleOpen}
          className="ui-press flex w-full min-h-12 items-center gap-3 rounded-panel border-2 border-brand-dark/20 bg-cream px-3 py-2.5 text-left shadow-sm sm:px-4"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-on-dark">
            <Icon name="mountain" className="h-5 w-5" strokeWidth={2} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="t-headline block truncate text-ink">{current.name}</span>
            <span className="block truncate text-caption text-ink-2">{current.badge}</span>
          </span>
          <ChevronIcon className={`h-4 w-4 shrink-0 rotate-90 text-ink-2 transition-transform ${open ? '-rotate-90' : ''}`} />
        </button>
      )}

      {open ? (
        <div
          id={dialogId}
          role="dialog"
          aria-label="Choose a place"
          className={popoverClass}
        >
          <div className="shrink-0 border-b border-hairline p-2">
            {variant === 'nav' ? null : searchField}
            <div className={`flex flex-wrap gap-1.5 ${variant === 'nav' ? '' : 'mt-2'}`}>
              {(['all', 'mountain', 'freshwater', 'saltwater'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={kindFilter === kind}
                  onClick={() => showResultsFor(query, kind)}
                  className="chip !min-h-8"
                >
                  {kind === 'all' ? 'All' : kindLabel(kind)}
                </button>
              ))}
            </div>
          </div>

          <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1">
            <div id={listboxId} role="listbox" aria-label="Places">
              {searching
                ? matches.map((match, index) => renderRow(match.row, index, match.via))
                : sections.map((section, sectionIndex) => (
                    <div key={section.id} role="group" aria-label={section.title}>
                      <p
                        aria-hidden
                        className="px-2 pb-1 pt-2 text-tag font-bold uppercase tracking-wide text-ink-2"
                      >
                        {section.title}
                      </p>
                      {section.rows.map((row, index) => renderRow(row, sectionStarts[sectionIndex] + index))}
                    </div>
                  ))}
            </div>
            <div aria-live="polite">
              {status !== 'ready' ? (
                <p className="px-3 py-4 text-meta text-ink-2">
                  {status === 'loading' ? 'Loading places…' : 'The places list did not load. Close this and try again.'}
                </p>
              ) : searching && matches.length === 0 ? (
                <div className="px-3 py-4 text-meta text-ink-2">
                  <p className="[overflow-wrap:anywhere]">
                    No {kindFilter === 'all' ? '' : `${kindLabel(kindFilter).toLowerCase()} `}places match “{query.trim()}”.
                  </p>
                  {matchesInOtherKinds > 0 ? (
                    <button
                      type="button"
                      onClick={() => showResultsFor(query, 'all')}
                      className="mt-1 min-h-11 font-bold text-brand underline underline-offset-2"
                    >
                      Show {matchesInOtherKinds} in all places
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        closeList();
                        setSiteSearchOpen(true);
                      }}
                      className="mt-1 min-h-11 font-bold text-brand underline underline-offset-2"
                    >
                      Search the whole site
                    </button>
                  )}
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-hairline bg-cream/60 px-3 py-2">
            <Link href="/map" onClick={closeList} className="text-sm font-bold text-brand underline underline-offset-2">
              Explore on map
            </Link>
            <Link
              href={conditionsTabHref('places')}
              onClick={closeList}
              className={`${buttonClass('green', 'sm')} !min-h-9`}
            >
              Browse all places
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function rowPickHref(row: HomePlaceSelectorRow, mode: PlaceHeroLinkMode, tab: MountainPlaceTabId): string {
  if (row.mountainSlug) return placeHeroMountainHref(row.mountainSlug, mode, tab);
  return row.href;
}

function PlaceRow({
  id,
  row,
  via,
  href,
  active,
  pinned,
  current,
  onHover,
  onPin,
  onPick,
}: {
  id: string;
  row: HomePlaceSelectorRow;
  /** The other name that matched the search, e.g. "Tuckerman Ravine". */
  via: string | null;
  href: string;
  active: boolean;
  pinned: boolean;
  current: boolean;
  onHover: () => void;
  onPin: (row: HomePlaceSelectorRow) => void;
  onPick: (row: HomePlaceSelectorRow) => void;
}) {
  return (
    <div
      role="presentation"
      onMouseMove={active ? undefined : onHover}
      className={`flex items-center rounded-control ${active ? 'bg-yellow-soft' : ''}`}
    >
      <Link
        id={id}
        role="option"
        aria-selected={active}
        tabIndex={-1}
        href={href}
        prefetch={false}
        onClick={(event) => {
          // A new-tab click leaves this page, and its picker, as they are.
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          onPick(row);
        }}
        className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 px-2 py-1 no-underline"
      >
        <Icon name={row.kind} label={kindLabel(row.kind)} className="h-5 w-5 shrink-0 text-brand" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-ink">{row.name}</span>
          <span className="block truncate text-caption text-ink-2">
            {via ? `${via} · ` : ''}
            {rowDetail(row)}
          </span>
        </span>
        {current ? <span className="shrink-0 text-caption font-bold text-brand">Open now</span> : null}
      </Link>
      <button
        type="button"
        aria-label={`${pinned ? 'Unpin' : 'Pin'} ${row.name}`}
        aria-pressed={pinned}
        // Tab reaches the star of the highlighted row only, not one stop per place.
        tabIndex={active ? 0 : -1}
        onClick={() => onPin(row)}
        className="ui-press flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-brand"
      >
        <span className="text-base leading-none" aria-hidden>
          {pinned ? '★' : '☆'}
        </span>
      </button>
    </div>
  );
}
