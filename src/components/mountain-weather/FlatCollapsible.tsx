'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';

/** Flat Bannquet collapsible row (no dark-green panel bar). */
export function FlatCollapsible({
  title,
  subtitle,
  defaultOpen = false,
  anchorId,
  children,
  className = '',
}: {
  title: ReactNode;
  subtitle?: string;
  defaultOpen?: boolean;
  anchorId?: string;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  useEffect(() => {
    if (!anchorId) return;
    const match = () => {
      if (typeof window !== 'undefined' && window.location.hash === `#${anchorId}`) {
        setOpen(true);
        document.getElementById(anchorId)?.scrollIntoView({ block: 'start' });
      }
    };
    match();
    window.addEventListener('hashchange', match);
    return () => window.removeEventListener('hashchange', match);
  }, [anchorId]);

  return (
    <section id={anchorId} className={`scroll-mt-4 ${className}`}>
      <button
        type="button"
        className="flex min-h-11 w-full items-center gap-2 border-t border-hairline px-2.5 py-2 text-left sm:px-3"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="min-w-0 flex-1">
          <span className="block font-heading text-tag font-bold uppercase tracking-wide text-ink-2 [overflow-wrap:anywhere]">
            {title}
          </span>
          {subtitle ? <span className="mt-0.5 block text-caption normal-case tracking-normal text-ink-2">{subtitle}</span> : null}
        </span>
        <Chevron open={open} />
      </button>
      <div id={panelId} className="collapse-body" data-open={open ? 'true' : 'false'}>
        <div className="min-h-0 overflow-hidden">
          <div className="px-2.5 pb-3 pt-0 sm:px-3">{children}</div>
        </div>
      </div>
    </section>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 12 12"
      aria-hidden="true"
      className={`h-3 w-3 shrink-0 text-ink-2 transition-transform duration-[var(--duration-menu)] ease-soft motion-reduce:transition-none ${open ? 'rotate-90' : ''}`}
    >
      <path d="M4 2 L8 6 L4 10" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}