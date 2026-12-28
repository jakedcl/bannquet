'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import { WORDS_COLUMNS, type ForecastWordsPeriod } from '@/lib/mountain-weather/forecast-words';

/** Key messages longer than this are cut to a few lines until opened. */
const LONG_MESSAGE = 180;
/** The same for one period's text, which wraps in a narrow column. */
const LONG_PERIOD = 330;

/**
 * Forecasters' key messages, then the written forecast, above the chart. Closed, it shows the first
 * message and the next periods; one button opens the rest of both.
 */
export function ForecastWordsPanel({
  messages,
  messagesCredit,
  title,
  credit,
  periods,
  summitsAbove,
}: {
  messages: string[];
  messagesCredit?: ReactNode;
  title: string | null;
  credit?: ReactNode;
  periods: ForecastWordsPeriod[];
  /** When set, title and credit belong to these, and the periods are the place's own forecast. */
  summitsAbove: ForecastWordsPeriod[];
}) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();

  useEffect(() => {
    const match = () => {
      if (window.location.hash === '#briefing') setOpen(true);
    };
    match();
    window.addEventListener('hashchange', match);
    return () => window.removeEventListener('hashchange', match);
  }, []);

  if (messages.length === 0 && periods.length === 0) return null;

  const longMessages = messages.length > 1 || (messages[0]?.length ?? 0) > LONG_MESSAGE;
  const morePeriods = periods.length > WORDS_COLUMNS;
  const nearby = summitsAbove.length > 0;
  const longPeriods = periods.slice(0, WORDS_COLUMNS).some((p) => p.text.length > LONG_PERIOD);
  // A phone shows two periods until opened, so it can need the button when a wide screen does not.
  const phoneOnly = !longMessages && !longPeriods && !morePeriods && !nearby;
  const hasMore = longMessages || longPeriods || nearby || periods.length > 2;

  return (
    <div id="briefing" className="scroll-mt-20 space-y-2 px-1 text-caption leading-snug">
      <div id={bodyId} className="space-y-2">
        {messages.length > 0 ? (
          <div className="border-b border-hairline pb-2">
            <WordsHeading title="Key messages" credit={messagesCredit} />
            <ul className="list-none space-y-1">
              {messages.map((message, i) => (
                <li key={i} className={`[overflow-wrap:anywhere] ${!open && i > 0 ? 'hidden' : ''}`}>
                  <p className={open ? '' : 'line-clamp-3 sm:line-clamp-2'}>{message.replace(/^(\d+)[.)]\s*/, messages.length > 1 && open ? '$1. ' : '')}</p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {periods.length > 0 ? (
          <div>
            {title && !nearby ? <WordsHeading title={title} credit={credit} /> : null}
            <div className="grid gap-x-4 gap-y-1.5 sm:grid-cols-3">
              {periods.map((p, i) => (
                <div key={p.key} className={open || i < 2 ? '' : i < WORDS_COLUMNS ? 'hidden sm:block' : 'hidden'}>
                  <p className={`[overflow-wrap:anywhere] ${!open && p.text.length > LONG_PERIOD ? 'line-clamp-7' : ''}`}>
                    <b>{p.name}{title && p.general && !nearby ? ' (general forecast)' : ''}:</b> <span className="text-ink-2">{p.text}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
        {open && nearby && title ? (
          <div className="border-t border-hairline pt-2">
            <WordsHeading title={title} credit={credit} />
            <div className="grid gap-x-4 gap-y-1.5 sm:grid-cols-3">
              {summitsAbove.map((p) => (
                <p key={p.key} className="[overflow-wrap:anywhere]">
                  <b>{p.name}:</b> <span className="text-ink-2">{p.text}</span>
                </p>
              ))}
            </div>
          </div>
        ) : null}
      </div>
      {hasMore ? (
        <button
          type="button"
          className={`fx-matrix-toggle-btn -ml-2 ${phoneOnly ? 'sm:hidden' : ''}`}
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? 'Less' : 'Full briefing'} <span aria-hidden="true">{open ? '▴' : '▾'}</span>
        </button>
      ) : null}
    </div>
  );
}

function WordsHeading({ title, credit }: { title: string; credit?: ReactNode }) {
  return (
    <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
      <h3 className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">{title}</h3>
      {credit}
    </div>
  );
}
