'use client';

import { useEffect, useState, type ReactNode } from 'react';

export type CardBriefingTab = {
  id: string;
  label: string;
  body: ReactNode;
  /** Who wrote this tab's words, and what place they are for. */
  credit?: ReactNode;
  /** A table that needs the card's full width, not a readable line length. */
  wide?: boolean;
};

/**
 * The detail behind a card, one tab at a time, always showing. A link to `#id` jumps to it; a link to `#<tab id>` also picks that tab.
 */
export function CardBriefing({ id, title, tabs }: { id: string; title: string; tabs: CardBriefingTab[] }) {
  const [picked, setPicked] = useState(tabs[0]?.id);
  const tabIds = tabs.map((t) => t.id).join(' ');

  useEffect(() => {
    const match = () => {
      const hash = window.location.hash.slice(1);
      const onTab = hash !== '' && tabIds.split(' ').includes(hash);
      if (!onTab && hash !== id) return;
      if (onTab) setPicked(hash);
      document.getElementById(id)?.scrollIntoView({ block: 'start' });
    };
    match();
    window.addEventListener('hashchange', match);
    return () => window.removeEventListener('hashchange', match);
  }, [id, tabIds]);

  const tab = tabs.find((t) => t.id === picked) ?? tabs[0];
  if (!tab) return null;

  return (
    <div id={id} className="scroll-mt-20 pb-1">
      <div className="fx-words-tabs" role="group" aria-label={title}>
        {tabs.map((t) => (
          <button key={t.id} type="button" className="fx-words-tab" aria-pressed={t.id === tab.id} onClick={() => setPicked(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div className={`space-y-1.5 pt-2 text-caption leading-snug [overflow-wrap:anywhere] ${tab.wide ? '' : 'max-w-4xl'}`} aria-live="polite">
        {tab.body}
        {tab.credit}
      </div>
    </div>
  );
}
