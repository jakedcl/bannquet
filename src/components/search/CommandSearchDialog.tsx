'use client';

import Image from 'next/image';
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/icons/Icon';
import { buttonClass } from '@/components/hub/Button';
import { CloseIcon } from '@/components/hub/Icons';
import {
  COMMAND_SEARCH_CATEGORIES,
  COMMAND_SEARCH_CATEGORY_LABELS,
  commandSearchCanShowOnMap,
  commandSearchItemIcon,
  commandSearchMapHref,
  commandSearchOpenHref,
  searchCommandIndex,
  type CommandSearchFilter,
  type CommandSearchItem,
} from '@/lib/command-search';
import { useCommandSearch } from './CommandSearchContext';
import { useCommandSearchIndex } from './useCommandSearchIndex';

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

function PreviewCard({
  item,
  onOpen,
  onMap,
}: {
  item: CommandSearchItem;
  onOpen: () => void;
  onMap: () => void;
}) {
  const showMap = commandSearchCanShowOnMap(item);
  return (
    <div className="flex min-h-0 flex-col gap-3 p-4">
      <div className="flex items-start gap-3">
        <Icon name={commandSearchItemIcon(item)} className="mt-0.5 h-6 w-6 shrink-0 text-brand" />
        <div className="min-w-0">
          <p className="text-tag font-bold uppercase tracking-wide text-ink-2">
            {COMMAND_SEARCH_CATEGORY_LABELS[item.category]}
          </p>
          <h3 className="t-headline text-ink [overflow-wrap:anywhere]">{item.title}</h3>
          {item.subtitle ? <p className="mt-1 text-caption text-ink-2 [overflow-wrap:anywhere]">{item.subtitle}</p> : null}
          {item.severity ? (
            <p className="mt-2 text-caption text-ink-2">
              Severity: <span className="font-bold text-ink">{item.severity}</span>
            </p>
          ) : null}
        </div>
      </div>
      {item.imageUrl ? (
        <div className="relative aspect-video overflow-hidden rounded-control border border-hairline bg-surface-gray">
          <Image src={item.imageUrl} alt="" fill unoptimized className="object-cover" sizes="320px" />
        </div>
      ) : null}
      <div className="mt-auto flex flex-wrap gap-2">
        <button type="button" className={buttonClass('yellow', 'sm')} onClick={onOpen}>
          Open page
        </button>
        {showMap ? (
          <button type="button" className={buttonClass('green', 'sm')} onClick={onMap}>
            Show on map
          </button>
        ) : null}
      </div>
    </div>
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
  const { items, state, load, quick } = useCommandSearchIndex();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<CommandSearchFilter>('all');
  const [active, setActive] = useState(0);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    load();
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [load]);

  const trimmed = query.trim();
  const results = useMemo(() => {
    if (!trimmed) return filter === 'all' ? quick : quick.filter((item) => item.category === filter);
    return searchCommandIndex(items, query, { filter, limit: 50 });
  }, [trimmed, filter, quick, items, query]);

  const current = results[Math.min(active, Math.max(results.length - 1, 0))];

  useEffect(() => {
    if (results.length === 0) return;
    document.getElementById(`${listId}-${Math.min(active, results.length - 1)}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, listId, results.length]);

  const close = onClose;

  const navigate = (href: string) => {
    router.push(href);
    close();
  };

  const openItem = (item: CommandSearchItem) => navigate(commandSearchOpenHref(item));
  const mapItem = (item: CommandSearchItem) => {
    const href = commandSearchMapHref(item);
    if (href) navigate(href);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (results.length === 0) return;
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((value) => (Math.min(value, results.length - 1) + step + results.length) % results.length);
    } else if (event.key === 'Enter') {
      if (!current) return;
      event.preventDefault();
      if ((event.metaKey || event.ctrlKey) && event.shiftKey && commandSearchCanShowOnMap(current)) {
        mapItem(current);
      } else {
        openItem(current);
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
              type="search"
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={results.length > 0 ? `${listId}-${Math.min(active, results.length - 1)}` : undefined}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="search"
              placeholder="Search mountains, waters, stations, people, pages…"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              className="!min-h-11 w-full !border-0 !bg-transparent !pl-9 !shadow-none focus:!outline-none"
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
          <div className="scrollbar-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-3 pt-2">
            <FilterPill
              active={filter === 'all'}
              onClick={() => {
                setFilter('all');
                setActive(0);
              }}
            >
              All
            </FilterPill>
            {COMMAND_SEARCH_CATEGORIES.map((category) => (
              <FilterPill
                key={category}
                active={filter === category}
                onClick={() => {
                  setFilter(category);
                  setActive(0);
                }}
              >
                {COMMAND_SEARCH_CATEGORY_LABELS[category]}
              </FilterPill>
            ))}
          </div>
        </div>

        {current ? (
          <div className="border-b border-hairline bg-surface-gray px-3 py-3 md:hidden">
            <PreviewCard item={current} onOpen={() => openItem(current)} onMap={() => mapItem(current)} />
          </div>
        ) : null}

        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[1fr_minmax(14rem,17rem)]">
          <div className="min-h-0 overflow-y-auto border-hairline md:border-r" aria-live="polite">
            {results.length > 0 ? (
              <ul id={listId} role="listbox" aria-label="Search results" className="ui-list">
                {results.map((item, index) => {
                  const on = index === Math.min(active, results.length - 1);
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
                        onClick={() => openItem(item)}
                        className="ui-row-press flex min-h-11 w-full items-center gap-2.5 px-3 py-2 text-left"
                      >
                        <Icon name={commandSearchItemIcon(item)} className="h-5 w-5 shrink-0 text-brand" />
                        <span className="flex min-w-0 flex-1 flex-col justify-center">
                          <span className="font-bold text-ink [overflow-wrap:anywhere]">{item.title}</span>
                          <span className="text-caption text-ink-2 [overflow-wrap:anywhere]">
                            {item.subtitle ?? COMMAND_SEARCH_CATEGORY_LABELS[item.category]}
                          </span>
                        </span>
                        <span className="hidden shrink-0 rounded-full bg-surface-gray px-2 py-0.5 text-tag font-bold text-ink-2 sm:inline">
                          {COMMAND_SEARCH_CATEGORY_LABELS[item.category]}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : trimmed && state === 'loading' ? (
              <p className="px-4 py-6 text-caption text-ink-2">Searching…</p>
            ) : (
              <p className="px-4 py-6 text-caption text-ink-2">
                {state === 'error'
                  ? 'The full search did not load. Menu pages still work; try again in a minute.'
                  : trimmed
                    ? 'No matches.'
                    : 'Type to search, or pick a quick action.'}
              </p>
            )}
          </div>

          <div className="hidden min-h-0 overflow-y-auto bg-surface-gray md:block">
            {current ? (
              <PreviewCard item={current} onOpen={() => openItem(current)} onMap={() => mapItem(current)} />
            ) : (
              <p className="p-4 text-caption text-ink-2">Highlight a result to preview it.</p>
            )}
          </div>
        </div>

        <footer className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-hairline bg-surface-gray px-3 py-2 text-tag text-ink-2 sm:px-4">
          <span>
            <kbd className="font-bold text-ink">↑↓</kbd> Navigate
          </span>
          <span>
            <kbd className="font-bold text-ink">↵</kbd> Open
          </span>
          <span className="hidden sm:inline">
            <kbd className="font-bold text-ink">⌘⇧↵</kbd> Show on map
          </span>
          <span>
            <kbd className="font-bold text-ink">Esc</kbd> Close
          </span>
        </footer>
      </div>
    </div>
  );
}

function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`chip !min-h-8 whitespace-nowrap !text-tag ${active ? '!bg-yellow !text-ink' : ''}`}
      aria-pressed={active}
    >
      {children}
    </button>
  );
}