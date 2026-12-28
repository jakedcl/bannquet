'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';

export type ForecastWordsTab = {
  id: string;
  label: string;
  body: ReactNode;
  /** Who wrote this tab's words, and what place they are for. */
  credit?: ReactNode;
};

/**
 * One quiet line in the forecast header. Opened, it is the forecasters' words one tab at a time:
 * the big picture, then each day and night.
 */
export function ForecastWordsPanel({ teaser, tabs }: { teaser: string; tabs: ForecastWordsTab[] }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState(tabs[0]?.id);
  const panelId = useId();

  useEffect(() => {
    const match = () => {
      if (window.location.hash === '#briefing') setOpen(true);
    };
    match();
    window.addEventListener('hashchange', match);
    return () => window.removeEventListener('hashchange', match);
  }, []);

  const tab = tabs.find((t) => t.id === picked) ?? tabs[0];
  if (!tab) return null;

  return (
    <div id="briefing" className="scroll-mt-20">
      <button type="button" className="fx-words-line" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((v) => !v)}>
        <span className="min-w-0 truncate">{open ? 'Forecaster’s briefing' : teaser}</span>
        <span aria-hidden="true" className="shrink-0">
          {open ? '▴' : '▾'}
        </span>
      </button>
      <div id={panelId} hidden={!open} className="pb-1">
        <div className="fx-words-tabs" role="group" aria-label="Forecaster’s briefing">
          {tabs.map((t) => (
            <button key={t.id} type="button" className="fx-words-tab" aria-pressed={t.id === tab.id} onClick={() => setPicked(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="max-w-4xl space-y-1.5 pt-2 text-caption leading-snug [overflow-wrap:anywhere]" aria-live="polite">
          {tab.body}
          {tab.credit}
        </div>
      </div>
    </div>
  );
}
