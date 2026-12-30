'use client';

import { useState, type ReactNode } from 'react';
import { CloseIcon } from '@/components/hub/Icons';
import type { MapLegendSwatch } from '@/lib/maps/map-legend';
import { mapLegendGlyphForRow } from '@/lib/maps/map-legend-icon';
import { useMediaQuery } from '@/lib/use-media-query';
import { MapLegendLayerIcon } from './MapLegendLayerIcon';

export type LegendSwatchValue = ReactNode | MapLegendSwatch;

function isMapLegendSwatch(swatch: LegendSwatchValue): swatch is MapLegendSwatch {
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

export function SwatchPreview({ swatch }: { swatch: LegendSwatchValue }) {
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

/** One row of any map legend: a check box (or radio dot), a swatch, a label and an optional count. */
export function LegendControl({
  kind = 'checkbox',
  checked,
  loading = false,
  swatch,
  label,
  detail,
  hint,
  count,
  indent = false,
  ariaLabel,
  rowId,
  iconMemberIds,
  onSelect,
}: {
  kind?: 'checkbox' | 'radio';
  checked: boolean;
  loading?: boolean;
  swatch?: LegendSwatchValue;
  label: ReactNode;
  detail?: ReactNode;
  hint?: ReactNode;
  count?: number | string;
  indent?: boolean;
  ariaLabel?: string;
  /** Registry legend row id — shows the approved layer icon when mapped. */
  rowId?: string;
  /** When a collapsed row covers several pin colors, each member's map swatch is reflected on the icon. */
  iconMemberIds?: readonly string[];
  onSelect: () => void;
}) {
  const mark = kind === 'radio' ? 'rounded-full' : 'rounded-tag';
  const footnote = detail ?? hint;
  const stackedNote = Boolean(footnote);
  const hasLayerIcon = rowId != null && mapLegendGlyphForRow(rowId) != null;
  const structuredSwatch = swatch !== undefined && isMapLegendSwatch(swatch) ? swatch : undefined;
  const showSwatch = swatch !== undefined && (!hasLayerIcon || !structuredSwatch);
  const iconSwatch = hasLayerIcon ? structuredSwatch : undefined;

  const check = (
    <span
      aria-hidden
      className={`flex h-4 w-4 shrink-0 items-center justify-center border-2 ${mark} ${
        checked ? 'border-brand bg-brand text-on-dark' : 'border-bevel-dark bg-surface text-transparent'
      }`}
    >
      {checked ? kind === 'radio' ? <span className="h-1.5 w-1.5 rounded-full bg-surface" /> : <LegendCheckIcon /> : null}
    </span>
  );

  const countNode = loading ? (
    <span className="shrink-0 text-caption tabular-nums text-ink-3">…</span>
  ) : count !== undefined ? (
    <span className="shrink-0 text-caption font-bold tabular-nums text-ink-3">
      {typeof count === 'number' ? count.toLocaleString('en-US') : count}
    </span>
  ) : null;

  return (
    <button
      type="button"
      role={kind}
      aria-checked={checked}
      aria-busy={loading || undefined}
      aria-label={ariaLabel}
      disabled={loading}
      onClick={onSelect}
      className={`flex w-full rounded-control px-1.5 py-0.5 text-left transition-colors hover:bg-surface/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light ${
        stackedNote ? 'flex-col gap-0.5' : 'min-h-8 items-center gap-2'
      } ${indent ? 'pl-6' : ''} ${loading ? 'cursor-wait opacity-70' : 'cursor-pointer'}`}
    >
      <span className={`flex w-full min-h-8 items-center gap-2 ${stackedNote ? '' : ''}`}>
        {check}
        {showSwatch ? <SwatchPreview swatch={swatch!} /> : null}
        {hasLayerIcon ? (
          <MapLegendLayerIcon rowId={rowId!} swatch={iconSwatch} memberIds={iconMemberIds} />
        ) : null}
        <span className="min-w-0 flex-1 text-caption font-semibold leading-snug text-ink [overflow-wrap:anywhere]">{label}</span>
        {countNode ? <span className={stackedNote ? '' : 'ml-auto'}>{countNode}</span> : null}
      </span>
      {stackedNote ? (
        <span
          className={`block w-full pr-1 text-caption font-normal leading-snug [overflow-wrap:anywhere] ${
            detail ? 'text-ink-3' : 'text-brown'
          } ${indent ? 'pl-12' : 'pl-10'}`}
        >
          {footnote}
        </span>
      ) : null}
    </button>
  );
}

/**
 * The chip and card every map's legend shares, for the overlay layout's `legend` slot. Phones: a compact chip that
 * opens a card above itself, in the stack (never over the search sheet). Desktop: the card, or the chip when
 * collapsed. A map supplies what goes inside: `children` is the scrolling body, `footer` sits under it.
 */
export function MapLegendShell({
  open: isOpen,
  onOpenChange: setOpen,
  title = 'Legend',
  ariaLabel = 'Map legend',
  notes,
  footer,
  children,
  panelSize = 'default',
}: {
  /** Controlled by `useMapOverlayPanels` so the Legend and Layers panels follow the overlay rules. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  ariaLabel?: string;
  /** Source notes behind the (i) button. */
  notes?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
  /** `tall` gives the unified map legend more room on desktop. */
  panelSize?: 'default' | 'tall';
}) {
  const isMobile = useMediaQuery('(max-width: 767px)', false);
  const [notesOpen, setNotesOpen] = useState(false);

  const panelHeightClass =
    panelSize === 'tall'
      ? 'max-h-[min(70vh,26rem)] md:max-h-[min(82vh,42rem)]'
      : 'max-h-[min(50vh,22rem)] md:max-h-[min(65vh,30rem)]';

  const card = isOpen ? (
    <section
      aria-label={ariaLabel}
      className={`map-legend-shell__interactive ui-panel map-panel ui-sheet-in flex w-[19rem] max-w-full flex-col overflow-hidden ${panelHeightClass}`}
    >
      <header className="flex shrink-0 items-center justify-between gap-1 border-b border-hairline bg-surface-cream px-2 py-1">
        <p className="min-w-0 truncate text-caption font-bold uppercase tracking-caps text-ink">{title}</p>
        <div className="flex shrink-0 items-center gap-1">
          {notes ? (
            <button
              type="button"
              aria-label="Legend source notes"
              aria-expanded={notesOpen}
              onClick={() => setNotesOpen((prev) => !prev)}
              className={`btn ui-press map-ctrl flex items-center justify-center text-ink ${notesOpen ? 'btn-yellow' : ''}`}
            >
              <InfoIcon className="h-4 w-4" />
            </button>
          ) : null}
          <button
            type="button"
            aria-label="Collapse legend"
            onClick={() => setOpen(false)}
            className="btn ui-press map-ctrl flex items-center justify-center text-ink"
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

      {children ? <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 py-0.5">{children}</div> : null}

      {footer}
    </section>
  ) : null;

  const chip = (
    <button
      type="button"
      aria-expanded={isOpen}
      aria-label={isOpen ? 'Close legend' : 'Open legend'}
      onClick={() => setOpen(!isOpen)}
      className={`map-legend-shell__interactive btn ui-press map-chip gap-1.5 text-ink ${isOpen ? 'btn-yellow' : ''}`}
    >
      <LegendIcon className="h-4 w-4" />
      <span>{title}</span>
    </button>
  );

  return (
    <div className="map-legend-shell flex min-h-0 max-w-full flex-col items-start gap-1.5">
      {card}
      {isMobile || !isOpen ? chip : null}
    </div>
  );
}
