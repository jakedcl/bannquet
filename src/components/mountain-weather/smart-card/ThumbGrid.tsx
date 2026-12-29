import type { ReactNode } from 'react';

/**
 * Wrapping grid for picture cards (place webcams, radar and snowfall maps). As many columns as fit,
 * extra cards go on new rows, and each row is only as tall as its own tallest card. Never scrolls sideways.
 */
export function ThumbGrid({ children }: { children: ReactNode }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3 px-2.5 sm:px-3">{children}</ul>
  );
}

/** Card frame that fills its grid cell. Put a THUMB_MEDIA_CLASS box first, then the text. */
export const THUMB_CARD_CLASS =
  'flex h-full w-full flex-col overflow-hidden rounded-control border border-hairline bg-page text-left no-underline';

/** For cards that are all text (stations): the same white beveled look as the page's other panels. */
export const THUMB_TEXT_CARD_CLASS = 'panel flex h-full w-full flex-col text-left no-underline';

/** Small card title, so a long camera or map name stays at two or three lines. */
export const THUMB_TITLE_CLASS = 'text-tag font-bold leading-tight text-ink';

/** Fixed 16:9 picture box; whatever is inside must fill it with h-full w-full. */
export const THUMB_MEDIA_CLASS = 'aspect-video w-full shrink-0 overflow-hidden bg-surface-gray';
