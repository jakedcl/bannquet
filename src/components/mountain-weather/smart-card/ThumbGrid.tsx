import type { ReactNode } from 'react';

/**
 * Wrapping grid for picture cards (place webcams, radar and snowfall maps). As many columns as fit,
 * extra cards go on new rows, and every row is as tall as the tallest one. Never scrolls sideways.
 */
export function ThumbGrid({ children }: { children: ReactNode }) {
  return (
    <ul className="grid auto-rows-fr grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3 px-2.5 sm:px-3">{children}</ul>
  );
}

/** Card frame that fills its grid cell. Put a THUMB_MEDIA_CLASS box first, then the text. */
export const THUMB_CARD_CLASS =
  'flex h-full w-full flex-col overflow-hidden rounded-control border border-hairline bg-page text-left no-underline';

/** Fixed 16:9 picture box; whatever is inside must fill it with h-full w-full. */
export const THUMB_MEDIA_CLASS = 'aspect-video w-full shrink-0 overflow-hidden bg-surface-gray';
