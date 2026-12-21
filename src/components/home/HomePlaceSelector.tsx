'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { conditionsTabHref } from '@/lib/conditions/hub-paths';
import {
  HOME_PLACE_COOKIE,
  HOME_PLACE_COOKIE_MAX_AGE_SEC,
  homePlaceHref,
} from '@/lib/conditions/home-place-paths';
import { canonicalPlaceId, placeHref } from '@/lib/mountain-weather/slugs';
import type { MountainPlaceTabId } from '@/lib/mountain-weather/mountain-place-tabs';
import { normalizeSearchText } from '@/lib/site-search';
import { homePlaceRowMatchesFilter } from '@/lib/conditions/home-place-selector-filter';
import type { PlaceKind } from '@/lib/places-directory';
import { Icon } from '@/components/icons/Icon';
import { buttonClass } from '@/components/hub/Button';
import { ChevronIcon } from '@/components/hub/Icons';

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

export type HomePlaceSelectorRow = {
  id: string;
  name: string;
  kind: PlaceKind;
  href: string;
  stateName: string;
  sectionTitle: string;
  mountainSlug: string | null;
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

function rowStorageId(row: HomePlaceSelectorRow): string {
  return row.mountainSlug ?? row.id;
}

function writeHomePlaceCookie(slug: string) {
  const value = encodeURIComponent(slug);
  document.cookie = `${HOME_PLACE_COOKIE}=${value}; path=/; max-age=${HOME_PLACE_COOKIE_MAX_AGE_SEC}; samesite=lax`;
}

export type HomePlaceSelectorVariant = 'bar' | 'hero';

/** Compact location bar with searchable curated places, pins, and recents. */
export function HomePlaceSelector(props: {
  current: HomePlaceSelectorCurrent;
  places: HomePlaceSelectorRow[];
  /** `hero` — title + picker live in the green page hero; `bar` — standalone cream card. */
  variant?: HomePlaceSelectorVariant;
  /** `home` → `/?place=`; `place` → `/places/[slug]` (default `home`). */
  placeLinkMode?: PlaceHeroLinkMode;
  /** Tab preserved when switching mountains (default `forecast`). */
  activeTab?: MountainPlaceTabId;
  /** Link to `?tab=more` on the current place (unified page More view). */
  moreHref?: string;
}) {
  const searchParams = useSearchParams();
  const searchKey = searchParams.toString();
  return (
    <HomePlaceSelectorBody
      key={`${props.current.slug}:${searchKey}`}
      {...props}
      variant={props.variant ?? 'bar'}
      placeLinkMode={props.placeLinkMode ?? 'home'}
      activeTab={props.activeTab ?? 'forecast'}
      moreHref={props.moreHref}
      placeFromUrl={searchParams.get('place')}
    />
  );
}

function HomePlaceSelectorBody({
  current,
  places,
  placeFromUrl,
  variant,
  placeLinkMode,
  activeTab,
  moreHref,
}: {
  current: HomePlaceSelectorCurrent;
  places: HomePlaceSelectorRow[];
  placeFromUrl: string | null;
  variant: HomePlaceSelectorVariant;
  placeLinkMode: PlaceHeroLinkMode;
  activeTab: MountainPlaceTabId;
  moreHref?: string;
}) {
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<PlaceKind | 'all'>('all');
  const pinned = useStorageList(pinStore);
  const recent = useStorageList(recentStore);

  const byId = useMemo(() => new Map(places.map((row) => [rowStorageId(row), row])), [places]);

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
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const normalizedQuery = normalizeSearchText(query);

  const filtered = useMemo(
    () => places.filter((row) => homePlaceRowMatchesFilter(row, kindFilter, normalizedQuery)),
    [places, kindFilter, normalizedQuery],
  );

  const pinnedRows = pinned
    .map((id) => byId.get(id))
    .filter((row): row is HomePlaceSelectorRow => Boolean(row))
    .filter((row) => homePlaceRowMatchesFilter(row, kindFilter, normalizedQuery));

  const recentRows = recent
    .filter((id) => !pinned.includes(id) && id !== current.slug)
    .map((id) => byId.get(id))
    .filter((row): row is HomePlaceSelectorRow => Boolean(row))
    .filter((row) => homePlaceRowMatchesFilter(row, kindFilter, normalizedQuery))
    .slice(0, MAX_RECENT);

  const listedAboveIds = useMemo(() => {
    const ids = new Set<string>();
    for (const row of [...pinnedRows, ...recentRows]) ids.add(rowStorageId(row));
    return ids;
  }, [pinnedRows, recentRows]);

  const browseRows = useMemo(
    () => filtered.filter((row) => !listedAboveIds.has(rowStorageId(row))),
    [filtered, listedAboveIds],
  );

  const togglePin = (row: HomePlaceSelectorRow, event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const id = rowStorageId(row);
    const next = pinned.includes(id) ? pinned.filter((item) => item !== id) : [id, ...pinned];
    pinStore.set(next);
  };

  const closeList = () => {
    setOpen(false);
    setQuery('');
  };

  const onPick = (row: HomePlaceSelectorRow) => {
    closeList();
    const id = rowStorageId(row);
    const nextRecent = [id, ...recent.filter((item) => item !== id)].slice(0, MAX_RECENT);
    recentStore.set(nextRecent);
    if (row.mountainSlug) writeHomePlaceCookie(row.mountainSlug);
  };

  const shellClass =
    variant === 'hero'
      ? `relative ${open ? 'z-40' : 'z-20'}`
      : 'relative z-20';

  const popoverClass =
    variant === 'hero'
      ? 'absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 max-h-[min(70vh,28rem)] overflow-hidden rounded-panel border-2 border-brand-dark/15 bg-page text-ink shadow-bar'
      : 'absolute left-0 right-0 top-[calc(100%+0.35rem)] max-h-[min(70vh,28rem)] overflow-hidden rounded-panel border-2 border-brand-dark/15 bg-page shadow-bar';

  return (
    <div ref={rootRef} className={shellClass}>
      {variant === 'hero' ? (
        <>
          <p className="eyebrow mb-0.5 text-yellow">{current.badge}</p>
          <div className="flex items-start gap-1">
            <h1 className="page-hero-title m-0 min-w-0 flex-1">
              <button
                type="button"
                aria-expanded={open}
                aria-controls={listboxId}
                aria-label={`${current.name}. Choose a different place`}
                onClick={() => setOpen((value) => !value)}
                className="home-place-hero-trigger ui-press flex w-full min-w-0 items-center gap-2 rounded-control py-0.5 pr-1 text-left text-on-dark"
              >
                <span className="min-w-0 flex-1 truncate">{current.name}</span>
                <ChevronIcon
                  className={`h-5 w-5 shrink-0 text-yellow transition-transform ${open ? '-rotate-90' : 'rotate-90'}`}
                />
              </button>
            </h1>
            {moreHref ? (
              <Link
                href={moreHref}
                className="ui-press -mr-1 mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-control text-on-dark"
                aria-label={`More info for ${current.name}`}
                title={`More info for ${current.name}`}
              >
                <Icon name="more" className="h-5 w-5" strokeWidth={2} />
              </Link>
            ) : null}
          </div>
        </>
      ) : (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listboxId}
          onClick={() => setOpen((value) => !value)}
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
          id={listboxId}
          role="dialog"
          aria-label="Choose a place"
          className={popoverClass}
        >
          <div className="border-b border-hairline p-2">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search mountains, rivers, coast…"
              className="field w-full"
              autoFocus
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(['all', 'mountain', 'freshwater', 'saltwater'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setKindFilter(kind)}
                  className={`chip !min-h-8 ${kindFilter === kind ? 'bg-yellow-soft' : ''}`}
                >
                  {kind === 'all' ? 'All' : kindLabel(kind)}
                </button>
              ))}
            </div>
          </div>

          <ul className="max-h-[min(52vh,22rem)] overflow-y-auto p-1">
            {pinnedRows.length ? (
              <Section title="Pinned">
                {pinnedRows.map((row) => (
                  <PlaceRow
                    key={`pin-${rowStorageId(row)}`}
                    row={row}
                    pinned={pinned.includes(rowStorageId(row))}
                    current={row.mountainSlug === current.slug}
                    placeLinkMode={placeLinkMode}
                    activeTab={activeTab}
                    onPin={togglePin}
                    onPick={onPick}
                  />
                ))}
              </Section>
            ) : null}
            {recentRows.length ? (
              <Section title="Recent">
                {recentRows.map((row) => (
                  <PlaceRow
                    key={`recent-${rowStorageId(row)}`}
                    row={row}
                    pinned={pinned.includes(rowStorageId(row))}
                    current={row.mountainSlug === current.slug}
                    placeLinkMode={placeLinkMode}
                    activeTab={activeTab}
                    onPin={togglePin}
                    onPick={onPick}
                  />
                ))}
              </Section>
            ) : null}
            <Section title={pinnedRows.length || recentRows.length ? 'All places' : 'Places'}>
              {browseRows.length ? (
                browseRows.map((row) => (
                  <PlaceRow
                    key={rowStorageId(row)}
                    row={row}
                    pinned={pinned.includes(rowStorageId(row))}
                    current={row.mountainSlug === current.slug}
                    placeLinkMode={placeLinkMode}
                    activeTab={activeTab}
                    onPin={togglePin}
                    onPick={onPick}
                  />
                ))
              ) : (
                <li className="px-3 py-4 text-meta text-ink-2">No places match.</li>
              )}
            </Section>
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline bg-cream/60 px-3 py-2">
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

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <li className="list-none">
      <p className="px-3 pb-1 pt-2 text-tag font-bold uppercase tracking-wide text-ink-2">{title}</p>
      <ul className="space-y-0.5">{children}</ul>
    </li>
  );
}

function rowPickHref(row: HomePlaceSelectorRow, mode: PlaceHeroLinkMode, tab: MountainPlaceTabId): string {
  if (row.mountainSlug) return placeHeroMountainHref(row.mountainSlug, mode, tab);
  return row.href;
}

function PlaceRow({
  row,
  pinned,
  current,
  placeLinkMode,
  activeTab,
  onPin,
  onPick,
}: {
  row: HomePlaceSelectorRow;
  pinned: boolean;
  current: boolean;
  placeLinkMode: PlaceHeroLinkMode;
  activeTab: MountainPlaceTabId;
  onPin: (row: HomePlaceSelectorRow, event: React.MouseEvent) => void;
  onPick: (row: HomePlaceSelectorRow) => void;
}) {
  return (
    <li>
      <Link
        href={rowPickHref(row, placeLinkMode, activeTab)}
        onClick={() => onPick(row)}
        className={`ui-row-press flex min-h-11 items-center gap-2 rounded-control px-2 py-1.5 no-underline ${current ? 'bg-yellow-soft' : ''}`}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-ink">{row.name}</span>
          <span className="block truncate text-caption text-ink-2">
            {kindLabel(row.kind)} · {row.stateName}
            {row.sectionTitle ? ` · ${row.sectionTitle}` : ''}
          </span>
        </span>
        <button
          type="button"
          aria-label={pinned ? 'Unpin place' : 'Pin place'}
          aria-pressed={pinned}
          onClick={(event) => onPin(row, event)}
          className="ui-press flex h-9 w-9 shrink-0 items-center justify-center rounded-control text-brand"
        >
          <span className="text-base leading-none" aria-hidden>
            {pinned ? '★' : '☆'}
          </span>
        </button>
      </Link>
    </li>
  );
}