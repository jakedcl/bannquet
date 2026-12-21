'use client';

import Image from 'next/image';
import { Icon } from '@/components/icons/Icon';
import { buttonClass } from '@/components/hub/Button';
import { searchIndexCardIcon } from '@/components/search/search-index-icon';
import {
  SEARCH_INDEX_TYPE_LABELS,
  type SearchIndexCard,
  type SearchIndexFilter,
} from '@/lib/search-index/types';
import { searchIndexCardCanShowOnMap, searchIndexCardMapHref } from '@/lib/search-index/search';

export function SearchIndexFilterPills({
  filter,
  onFilter,
}: {
  filter: SearchIndexFilter;
  onFilter: (next: SearchIndexFilter) => void;
}) {
  const types: SearchIndexFilter[] = ['all', 'place', 'station', 'webcam', 'alert', 'map_image', 'community'];
  return (
    <div className="scrollbar-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-3 pt-2">
      {types.map((type) => (
        <button
          key={type}
          type="button"
          onClick={() => onFilter(type)}
          className={`chip !min-h-8 whitespace-nowrap !text-tag ${filter === type ? '!bg-yellow !text-ink' : ''}`}
          aria-pressed={filter === type}
        >
          {type === 'all' ? 'All' : SEARCH_INDEX_TYPE_LABELS[type]}
        </button>
      ))}
    </div>
  );
}

export function SearchIndexPreview({
  card,
  onOpen,
  onMap,
}: {
  card: SearchIndexCard;
  onOpen: () => void;
  onMap: () => void;
}) {
  const showMap = searchIndexCardCanShowOnMap(card);
  return (
    <div className="flex min-h-0 flex-col gap-3 p-4">
      <div className="flex items-start gap-3">
        <Icon name={searchIndexCardIcon(card)} className="mt-0.5 h-6 w-6 shrink-0 text-brand" />
        <div className="min-w-0">
          {card.badge ? (
            <p className="text-tag font-bold uppercase tracking-wide text-ink-2">{card.badge}</p>
          ) : (
            <p className="text-tag font-bold uppercase tracking-wide text-ink-2">
              {SEARCH_INDEX_TYPE_LABELS[card.type]}
            </p>
          )}
          <h3 className="t-headline text-ink [overflow-wrap:anywhere]">{card.title}</h3>
          {card.subtitle ? <p className="mt-1 text-caption text-ink-2 [overflow-wrap:anywhere]">{card.subtitle}</p> : null}
          {card.severity ? (
            <p className="mt-2 text-caption text-ink-2">
              Severity: <span className="font-bold text-ink">{card.severity}</span>
            </p>
          ) : null}
        </div>
      </div>
      {card.imageUrl ? (
        <div className="relative aspect-video overflow-hidden rounded-control border border-hairline bg-surface-gray">
          <Image src={card.imageUrl} alt="" fill unoptimized className="object-cover" sizes="320px" />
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

export function SearchIndexResultList({
  listId,
  results,
  activeIndex,
  onActiveIndex,
  onOpen,
}: {
  listId: string;
  results: readonly SearchIndexCard[];
  activeIndex: number;
  onActiveIndex: (index: number) => void;
  onOpen: (card: SearchIndexCard) => void;
}) {
  if (results.length === 0) return null;
  return (
    <ul id={listId} role="listbox" aria-label="Search results" className="ui-list">
      {results.map((card, index) => {
        const on = index === activeIndex;
        return (
          <li
            key={card.id}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={on}
            className={on ? 'bg-yellow-soft' : ''}
            onMouseMove={() => onActiveIndex(index)}
          >
            <button
              type="button"
              tabIndex={-1}
              onClick={() => onOpen(card)}
              className="ui-row-press flex min-h-11 w-full items-center gap-2.5 px-3 py-2 text-left"
            >
              <Icon name={searchIndexCardIcon(card)} className="h-5 w-5 shrink-0 text-brand" />
              <span className="flex min-w-0 flex-1 flex-col justify-center">
                <span className="font-bold text-ink [overflow-wrap:anywhere]">{card.title}</span>
                <span className="text-caption text-ink-2 [overflow-wrap:anywhere]">
                  {card.subtitle ?? card.badge ?? SEARCH_INDEX_TYPE_LABELS[card.type]}
                </span>
              </span>
              <span className="hidden shrink-0 rounded-full bg-surface-gray px-2 py-0.5 text-tag font-bold text-ink-2 sm:inline">
                {card.badge ?? SEARCH_INDEX_TYPE_LABELS[card.type]}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function searchIndexNavigateMapHref(card: SearchIndexCard): string | null {
  return searchIndexCardMapHref(card);
}