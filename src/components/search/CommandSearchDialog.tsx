'use client';

import Link from 'next/link';
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/icons/Icon';
import { buttonClass } from '@/components/hub/Button';
import { CloseIcon } from '@/components/hub/Icons';
import {
  commandSearchCanShowOnMap,
  commandSearchItemIcon,
  commandSearchMapHref,
  commandSearchOpenHref,
  commandSearchQuickActions,
  type CommandSearchItem,
} from '@/lib/command-search';
import {
  SearchIndexFilterPills,
  SearchIndexPreview,
  SearchIndexResultList,
  searchIndexNavigateMapHref,
} from '@/components/search/SearchIndexResults';
import { pushRecentSearch, readRecentSearches } from '@/lib/search-index/recent';
import { searchIndexCards, searchIndexCardCanShowOnMap } from '@/lib/search-index/search';
import type { SearchIndexCard, SearchIndexFilter } from '@/lib/search-index/types';
import { useCommandSearch } from './CommandSearchContext';
import { useSearchIndex } from './useSearchIndex';

function subscribe() {
  return () => {};
}

function SearchIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M9 3.5a5.5 5.5 0 104.227 9.027l2.873 2.873a.75.75 0 101.06-1.06l-2.873-2.874A5.5 5.5 0 009 3.5zM5 9a4 4 0 118 0 4 4 0 01-8 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export function CommandSearchDialog() {
  const { open, setOpen } = useCommandSearch();
  const ready = useSyncExternalStore(subscribe, () => true, () => false);

  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [open]);

  if (!open || !ready) return null;

  return createPortal(<CommandSearchPanel onClose={() => setOpen(false)} />, document.body);
}

function CommandSearchPanel({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { items, state, load } = useSearchIndex();
  const quick = useMemo(() => commandSearchQuickActions(), []);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchIndexFilter>('all');
  const [active, setActive] = useState(0);
  const recents = readRecentSearches();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    load();
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [load]);

  const trimmed = query.trim();
  const cardResults = useMemo(() => {
    if (!trimmed) return [] as SearchIndexCard[];
    return searchIndexCards(items, query, { filter, limit: 50 });
  }, [trimmed, filter, items, query]);

  const quickResults = useMemo(() => {
    if (trimmed) return [] as CommandSearchItem[];
    return quick;
  }, [trimmed, quick]);

  const resultCount = trimmed ? cardResults.length : quickResults.length;
  const currentCard = trimmed ? cardResults[Math.min(active, Math.max(cardResults.length - 1, 0))] : undefined;
  const currentQuick = !trimmed ? quickResults[Math.min(active, Math.max(quickResults.length - 1, 0))] : undefined;

  useEffect(() => {
    if (resultCount === 0) return;
    document.getElementById(`${listId}-${Math.min(active, resultCount - 1)}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, listId, resultCount]);

  const close = onClose;

  const navigate = (href: string, recentLabel?: string) => {
    const label = recentLabel?.trim() || trimmed;
    if (label) pushRecentSearch(label);
    router.push(href);
    close();
  };

  const openCard = (card: SearchIndexCard) => navigate(card.href, card.title);
  const mapCard = (card: SearchIndexCard) => {
    const href = searchIndexNavigateMapHref(card);
    if (href) navigate(href, card.title);
  };

  const openQuick = (item: CommandSearchItem) => navigate(commandSearchOpenHref(item), item.title);
  const mapQuick = (item: CommandSearchItem) => {
    const href = commandSearchMapHref(item);
    if (href) navigate(href, item.title);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (resultCount === 0) return;
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((value) => (Math.min(value, resultCount - 1) + step + resultCount) % resultCount);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (trimmed && currentCard) {
        if ((event.metaKey || event.ctrlKey) && event.shiftKey && searchIndexCardCanShowOnMap(currentCard)) {
          mapCard(currentCard);
        } else {
          openCard(currentCard);
        }
      } else if (!trimmed && currentQuick) {
        if ((event.metaKey || event.ctrlKey) && event.shiftKey && commandSearchCanShowOnMap(currentQuick)) {
          mapQuick(currentQuick);
        } else {
          openQuick(currentQuick);
        }
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close();
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-start justify-center p-4 pt-[max(1rem,10dvh)] sm:p-6" role="presentation">
      <button
        type="button"
        aria-label="Close search"
        className="absolute inset-0 bg-ink/45 backdrop-blur-sm"
        onClick={close}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search Bannquet"
        className="relative flex max-h-[min(85dvh,40rem)] w-full max-w-4xl flex-col overflow-hidden rounded-panel border border-hairline bg-surface text-ink shadow-panel"
        onKeyDown={onKeyDown}
      >
        <div className="border-b border-hairline px-3 pt-3 sm:px-4">
          <div className="relative flex items-center">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
            <input
              ref={inputRef}
              type="text"
              inputMode="search"
              role="combobox"
              aria-label="Search Bannquet"
              aria-expanded
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={resultCount > 0 ? `${listId}-${Math.min(active, resultCount - 1)}` : undefined}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="search"
              placeholder="Mountains, rivers, stations, webcams…"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              className="!min-h-11 w-full !border-0 !bg-transparent !pl-9 !pr-12 !shadow-none focus:!outline-none"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                className={`${buttonClass('plain', 'icon')} absolute right-1 top-1/2 -translate-y-1/2`}
                onClick={() => {
                  setQuery('');
                  setActive(0);
                }}
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            ) : null}
          </div>
          <SearchIndexFilterPills
            filter={filter}
            onFilter={(next) => {
              setFilter(next);
              setActive(0);
            }}
          />
        </div>

        {currentCard ? (
          <div className="border-b border-hairline bg-surface-gray px-3 py-3 md:hidden">
            <SearchIndexPreview card={currentCard} onOpen={() => openCard(currentCard)} onMap={() => mapCard(currentCard)} />
          </div>
        ) : null}

        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[1fr_minmax(14rem,17rem)]">
          <div className="min-h-0 overflow-y-auto border-hairline md:border-r" aria-live="polite">
            {!trimmed && recents.length > 0 ? (
              <div className="border-b border-hairline px-3 py-2">
                <p className="text-tag font-bold uppercase tracking-wide text-ink-2">Recent</p>
                <ul className="mt-1 flex flex-wrap gap-1.5">
                  {recents.map((row) => (
                    <li key={row.at}>
                      <button
                        type="button"
                        className="chip !min-h-8 !text-tag"
                        onClick={() => {
                          setQuery(row.query);
                          setActive(0);
                        }}
                      >
                        {row.query}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {trimmed ? (
              cardResults.length > 0 ? (
                <SearchIndexResultList
                  listId={listId}
                  results={cardResults}
                  activeIndex={Math.min(active, cardResults.length - 1)}
                  onActiveIndex={setActive}
                  onOpen={openCard}
                />
              ) : state === 'loading' ? (
                <p className="px-4 py-6 text-caption text-ink-2">Searching…</p>
              ) : (
                <p className="px-4 py-6 text-caption text-ink-2">
                  {state === 'error' ? 'The search index did not load. Try again in a minute.' : 'No matches.'}
                </p>
              )
            ) : quickResults.length > 0 ? (
              <ul id={listId} role="listbox" aria-label="Quick links" className="ui-list">
                {quickResults.map((item, index) => {
                  const on = index === Math.min(active, quickResults.length - 1);
                  return (
                    <li
                      key={item.id}
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected={on}
                      className={on ? 'bg-yellow-soft' : ''}
                      onMouseMove={() => setActive(index)}
                    >
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => openQuick(item)}
                        className="ui-row-press flex min-h-11 w-full items-center gap-2.5 px-3 py-2 text-left"
                      >
                        <Icon name={commandSearchItemIcon(item)} className="h-5 w-5 shrink-0 text-brand" />
                        <span className="flex min-w-0 flex-1 flex-col justify-center">
                          <span className="font-bold text-ink [overflow-wrap:anywhere]">{item.title}</span>
                          <span className="text-caption text-ink-2 [overflow-wrap:anywhere]">{item.subtitle ?? 'Page'}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-4 py-6 text-caption text-ink-2">Type to search the site.</p>
            )}
          </div>

          <div className="hidden min-h-0 overflow-y-auto bg-surface-gray md:block">
            {currentCard ? (
              <SearchIndexPreview card={currentCard} onOpen={() => openCard(currentCard)} onMap={() => mapCard(currentCard)} />
            ) : (
              <p className="p-4 text-caption text-ink-2">Highlight a result to preview it.</p>
            )}
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-hairline bg-surface-gray px-3 py-2 text-tag text-ink-2 sm:px-4">
          <div className="hidden flex-wrap items-center gap-x-4 gap-y-1 md:flex">
            <span>
              <kbd className="font-bold text-ink">↑↓</kbd> Navigate
            </span>
            <span>
              <kbd className="font-bold text-ink">↵</kbd> Open
            </span>
            <span>
              <kbd className="font-bold text-ink">⌘⇧↵</kbd> Show on map
            </span>
            <span>
              <kbd className="font-bold text-ink">Esc</kbd> Close
            </span>
          </div>
          <Link href="/explore" onClick={close} className="font-bold text-ink underline-offset-2 hover:underline">
            Browse everything ›
          </Link>
        </footer>
      </div>
    </div>
  );
}