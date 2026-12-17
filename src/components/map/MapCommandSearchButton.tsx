'use client';

import { useCommandSearch } from '@/components/search/CommandSearchContext';

function SearchIcon({ className = 'h-4 w-4' }: { className?: string }) {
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

/** Opens the site-wide command palette (same index as the header Search… ⌘K). */
export function MapCommandSearchButton({ compact = false }: { compact?: boolean }) {
  const { setOpen } = useCommandSearch();

  if (compact) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search map"
        className="btn ui-press map-ctrl map-chip flex items-center justify-center text-ink"
      >
        <SearchIcon className="h-5 w-5" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="map-chip btn ui-press flex min-h-[2.25rem] max-w-full items-center gap-2 rounded-control border border-hairline bg-surface px-3 text-left text-caption font-bold text-ink shadow-panel hover:bg-surface-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light"
    >
      <SearchIcon className="shrink-0 opacity-80" />
      <span className="min-w-0 truncate">Search map…</span>
      <kbd className="hidden shrink-0 rounded border border-hairline bg-surface-gray px-1.5 py-0.5 text-tag font-bold text-ink-2 sm:inline">
        ⌘K
      </kbd>
    </button>
  );
}