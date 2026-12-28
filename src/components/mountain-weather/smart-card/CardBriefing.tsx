'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';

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
 * One quiet line in a card's header. Opened, it shows the detail behind the card one tab at a time.
 * With no teaser there is no line to tap: the tabs always show. A link to `#id` opens it; a link to `#<tab id>` opens it on that tab.
 */
export function CardBriefing({ id, title, teaser, tabs }: { id: string; title: string; teaser?: string; tabs: CardBriefingTab[] }) {
  const [open, setOpen] = useState(teaser == null);
  const [picked, setPicked] = useState(tabs[0]?.id);
  const panelId = useId();
  const tabIds = tabs.map((t) => t.id).join(' ');

  useEffect(() => {
    const match = () => {
      const hash = window.location.hash.slice(1);
      const onTab = hash !== '' && tabIds.split(' ').includes(hash);
      if (!onTab && hash !== id) return;
      if (onTab) setPicked(hash);
      setOpen(true);
      document.getElementById(id)?.scrollIntoView({ block: 'start' });
    };
    match();
    window.addEventListener('hashchange', match);
    return () => window.removeEventListener('hashchange', match);
  }, [id, tabIds]);

  const tab = tabs.find((t) => t.id === picked) ?? tabs[0];
  if (!tab) return null;

  return (
    <div id={id} className="scroll-mt-20">
      {teaser != null ? (
        <button type="button" className="fx-words-line" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((v) => !v)}>
          <span className="min-w-0 truncate">{open ? title : teaser}</span>
          <span aria-hidden="true" className="shrink-0">
            {open ? '▴' : '▾'}
          </span>
        </button>
      ) : null}
      <div id={panelId} hidden={!open} className="pb-1">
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
    </div>
  );
}
