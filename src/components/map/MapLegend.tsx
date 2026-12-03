'use client';

import { useState, type ReactNode } from 'react';
import { CloseIcon } from '@/components/hub/Icons';
import {
  groupMapLegendRows,
  type MapLegendGroupSpec,
  type MapLegendRowBase,
  type MapLegendSwatch,
} from '@/lib/maps/map-legend';
import { useMediaQuery } from '@/lib/use-media-query';

export type MapLegendRow = MapLegendRowBase<ReactNode | MapLegendSwatch>;

export type MapLegendProps = {
  rows: readonly MapLegendRow[];
  onToggle: (id: string) => void;
  groups?: readonly MapLegendGroupSpec[];
  title?: string;
  notes?: ReactNode;
  extraControls?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  ariaLabel?: string;
};

function isMapLegendSwatch(swatch: ReactNode | MapLegendSwatch): swatch is MapLegendSwatch {
  return (
    typeof swatch === 'object' &&
    swatch !== null &&
    'kind' in swatch &&
    (swatch.kind === 'dot' || swatch.kind === 'line' || swatch.kind === 'fill' || swatch.kind === 'gradient')
  );
}

function LegendCheckIcon() {
  return (
    <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2.5 6.2 5 8.7 9.5 3.5" />
    </svg>
  );
}

function InfoIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="10" cy="10" r="8" />
      <path d="M10 9v5" />
      <circle cx="10" cy="6.2" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

function LegendIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="4.5" cy="5.5" r="1.5" fill="currentColor" stroke="none" />
      <path d="M8.5 5.5h8" />
      <circle cx="4.5" cy="10" r="1.5" fill="currentColor" stroke="none" />
      <path d="M8.5 10h8" />
      <circle cx="4.5" cy="14.5" r="1.5" fill="currentColor" stroke="none" />
      <path d="M8.5 14.5h8" />
    </svg>
  );
}

function SwatchPreview({ swatch }: { swatch: ReactNode | MapLegendSwatch }) {
  if (!isMapLegendSwatch(swatch)) {
    return <span className="inline-flex shrink-0 items-center justify-center">{swatch}</span>;
  }

  if (swatch.kind === 'dot') {
    return swatch.ring ? (
      <span
        aria-hidden
        className="inline-block h-3 w-3 shrink-0 rounded-full border-2 bg-surface"
        style={{ borderColor: swatch.color }}
      />
    ) : (
      <span
        aria-hidden
        className="inline-block h-3 w-3 shrink-0 rounded-full border border-ink"
        style={{ backgroundColor: swatch.color }}
      />
    );
  }

  if (swatch.kind === 'line') {
    return (
      <span
        aria-hidden
        className={`inline-block h-0 w-4 shrink-0 border-t-2 ${swatch.dashed ? 'border-dashed' : 'border-solid'}`}
        style={{ borderColor: swatch.color }}
      />
    );
  }

  if (swatch.kind === 'fill') {
    return (
      <span
        aria-hidden
        className="inline-block h-3 w-4 shrink-0 rounded-tag border border-ink/40 opacity-75"
        style={{
          backgroundColor: swatch.color,
          borderColor: swatch.borderColor,
        }}
      />
    );
  }

  const gradientBg =
    swatch.stops.length > 1
      ? `linear-gradient(to right, ${swatch.stops.join(', ')})`
      : (swatch.stops[0] ?? 'transparent');

  return (
    <span
      aria-hidden
      className="inline-block h-3 w-6 shrink-0 rounded-tag border border-ink/40"
      style={{ background: gradientBg }}
    />
  );
}

function LegendRowButton({
  row,
  onToggle,
}: {
  row: MapLegendRow;
  onToggle: (id: string) => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={row.checked}
      aria-busy={row.loading || undefined}
      disabled={row.loading}
      onClick={() => onToggle(row.id)}
      className={`flex min-h-11 w-full items-center gap-2.5 rounded-control px-2 py-1.5 text-left transition-colors squircle hover:bg-surface/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light ${
        row.loading ? 'cursor-wait opacity-70' : 'cursor-pointer'
      }`}
    >
      <span
        aria-hidden
        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-tag border-2 squircle ${
          row.checked ? 'border-brand bg-brand text-on-dark' : 'border-bevel-dark bg-surface text-transparent'
        }`}
      >
        {row.checked ? <LegendCheckIcon /> : null}
      </span>
      <SwatchPreview swatch={row.swatch} />
      <span className="min-w-0 flex-1 text-caption leading-snug text-ink [overflow-wrap:anywhere]">
        {row.label}
      </span>
      {row.loading ? (
        <span className="ml-auto shrink-0 text-caption tabular-nums text-ink-3">…</span>
      ) : row.count !== undefined ? (
        <span className="ml-auto shrink-0 text-caption font-bold tabular-nums text-ink-3">
          {row.count}
        </span>
      ) : null}
    </button>
  );
}

export function MapLegend({
  rows,
  onToggle,
  groups,
  title = 'Legend',
  notes,
  extraControls,
  open,
  defaultOpen,
  onOpenChange,
  className = 'absolute bottom-[calc(2rem+env(safe-area-inset-bottom))] left-2.5 z-20 flex flex-col items-start gap-2 md:bottom-8',
  ariaLabel = 'Map legend',
}: MapLegendProps) {
  const isMobile = useMediaQuery('(max-width: 767px)', false);
  const [desktopOpen, setDesktopOpen] = useState(defaultOpen ?? true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);

  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : isMobile ? mobileOpen : desktopOpen;

  const setOpen = (next: boolean) => {
    if (!isControlled) {
      if (isMobile) setMobileOpen(next);
      else setDesktopOpen(next);
    }
    onOpenChange?.(next);
  };

  const sections = groupMapLegendRows(rows, groups);
  const hasContent = sections.length > 0 || Boolean(extraControls) || Boolean(notes);
  if (!hasContent) return null;

  const cardClass = isMobile
    ? 'ui-panel ui-sheet-in absolute bottom-full left-0 mb-2 flex max-h-[min(58vh,26rem)] w-[min(20rem,calc(100vw-1.25rem))] flex-col overflow-hidden'
    : 'ui-panel ui-sheet-in flex max-h-[min(65vh,30rem)] w-[min(19rem,calc(100vw-2rem))] flex-col overflow-hidden';

  const card = isOpen ? (
    <section aria-label={ariaLabel} className={cardClass}>
      <header className="flex shrink-0 items-center justify-between gap-1 border-b border-hairline bg-surface-cream px-2.5 py-1">
        <p className="min-w-0 truncate text-caption font-bold uppercase tracking-caps text-ink">
          {title}
        </p>
        <div className="flex shrink-0 items-center gap-1">
          {notes ? (
            <button
              type="button"
              aria-label="Legend source notes"
              aria-expanded={notesOpen}
              onClick={() => setNotesOpen((prev) => !prev)}
              className={`btn ui-press flex h-11 w-11 items-center justify-center !p-0 text-ink ${notesOpen ? 'btn-yellow' : ''}`}
            >
              <InfoIcon className="h-4 w-4" />
            </button>
          ) : null}
          <button
            type="button"
            aria-label="Collapse legend"
            onClick={() => setOpen(false)}
            className="btn ui-press flex h-11 w-11 items-center justify-center !p-0 text-ink"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      </header>

      {notes && notesOpen ? (
        <div className="max-h-44 shrink-0 overflow-y-auto overscroll-contain border-b border-hairline bg-surface-cream px-3 py-2 text-caption leading-snug text-ink-2">
          {notes}
        </div>
      ) : null}

      {sections.length > 0 ? (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
          <div className="flex flex-col gap-1">
            {sections.map((section) => {
              const list = (
                <div className="flex flex-col gap-0.5">
                  {section.rows.map((row) => (
                    <LegendRowButton key={row.id} row={row} onToggle={onToggle} />
                  ))}
                </div>
              );

              if (section.label === null) {
                return (
                  <div key={section.id} className="flex flex-col gap-0.5">
                    {list}
                  </div>
                );
              }

              return (
                <details
                  key={section.id}
                  open={section.defaultOpen}
                  className="rounded-panel border border-hairline bg-surface/50 px-1 py-0.5 squircle"
                >
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-2 text-caption font-bold uppercase tracking-caps text-ink [&::-webkit-details-marker]:hidden">
                    <span className="truncate">{section.label}</span>
                    <span className="shrink-0 text-caption font-normal tabular-nums text-ink-3">
                      {section.rows.length}
                    </span>
                  </summary>
                  <div className="pb-1">{list}</div>
                </details>
              );
            })}
          </div>
        </div>
      ) : null}

      {extraControls ? (
        <div className="shrink-0 border-t border-hairline bg-surface-cream px-2.5 py-2">
          {extraControls}
        </div>
      ) : null}
    </section>
  ) : null;

  return (
    <div className={className}>
      {isMobile ? (
        <div className="relative">
          {card}
          <button
            type="button"
            aria-expanded={isOpen}
            aria-label={isOpen ? 'Close legend' : 'Open legend'}
            onClick={() => setOpen(!isOpen)}
            className={`btn ui-press min-h-11 gap-1.5 !px-3 text-ink ${isOpen ? 'btn-yellow' : ''}`}
          >
            <LegendIcon className="h-4 w-4" />
            <span>{title}</span>
          </button>
        </div>
      ) : isOpen ? (
        card
      ) : (
        <button
          type="button"
          aria-expanded={false}
          aria-label="Open legend"
          onClick={() => setOpen(true)}
          className="btn ui-press min-h-11 gap-1.5 !px-3 text-ink"
        >
          <LegendIcon className="h-4 w-4" />
          <span>{title}</span>
        </button>
      )}
    </div>
  );
}
