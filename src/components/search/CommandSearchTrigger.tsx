'use client';

import { useCommandSearch } from './CommandSearchContext';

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

/** Top-bar control that opens the command palette. */
export function CommandSearchTrigger({ compact = false }: { compact?: boolean }) {
  const { setOpen } = useCommandSearch();

  if (compact) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search"
        className="ui-press flex h-11 w-11 items-center justify-center rounded-control text-on-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow md:hidden"
      >
        <SearchIcon className="h-6 w-6" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="ui-press hidden min-h-11 max-w-[14rem] flex-1 items-center gap-2 rounded-control border border-on-dark/25 bg-on-dark/10 px-3 text-left text-caption text-on-dark/90 hover:bg-on-dark/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow md:flex lg:max-w-xs"
    >
      <SearchIcon className="h-4 w-4 shrink-0 opacity-80" />
      <span className="min-w-0 flex-1 truncate">Search…</span>
      <kbd className="hidden shrink-0 rounded border border-on-dark/30 bg-on-dark/15 px-1.5 py-0.5 text-tag font-bold text-on-dark/80 lg:inline">
        ⌘K
      </kbd>
    </button>
  );
}