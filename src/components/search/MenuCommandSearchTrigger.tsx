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

/** Opens ⌘K search from the hamburger menu and closes the drawer first. */
export function MenuCommandSearchTrigger({ onMenuClose }: { onMenuClose: () => void }) {
  const { setOpen } = useCommandSearch();

  return (
    <button
      type="button"
      onClick={() => {
        onMenuClose();
        setOpen(true);
      }}
      className="ui-press flex min-h-11 w-full items-center gap-2.5 rounded-panel border border-hairline bg-surface-gray/80 px-3 text-left text-sm text-ink-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      <SearchIcon className="h-5 w-5 shrink-0 text-ink-2" />
      <span className="min-w-0 flex-1 truncate">Search Bannquet…</span>
      <kbd className="hidden shrink-0 rounded border border-hairline bg-page px-1.5 py-0.5 text-tag font-bold text-ink-2 sm:inline">
        ⌘K
      </kbd>
    </button>
  );
}