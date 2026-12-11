'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { CloseIcon } from '@/components/hub/Icons';
import type { MapLegendSwatch } from '@/lib/maps/map-legend';
import { WEATHER_BACKGROUND_GROUPS, type WeatherLegendRow, type WeatherLegendSections } from '@/lib/maps/weather-map-legend';
import { weatherRasterTiles } from '@/lib/maps/weather-raster-tiles';
import { useMediaQuery } from '@/lib/use-media-query';

function CheckIcon() {
  return (
    <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2.5 6.2 5 8.7 9.5 3.5" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="10" cy="10" r="8" />
      <path d="M10 9v5" />
      <circle cx="10" cy="6.2" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

function LegendIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="4.5" cy="5.5" r="1.5" fill="currentColor" stroke="none" />
      <path d="M8.5 5.5h8" />
      <circle cx="4.5" cy="10" r="1.5" fill="currentColor" stroke="none" />
      <path d="M8.5 10h8" />
      <circle cx="4.5" cy="14.5" r="1.5" fill="currentColor" stroke="none" />
      <path d="M8.5 14.5h8" />
    </svg>
  );
}

function Swatch({ swatch }: { swatch: MapLegendSwatch }) {
  if (swatch.kind === 'dot') {
    return <span aria-hidden className="inline-block h-3 w-3 shrink-0 rounded-full border border-ink" style={{ backgroundColor: swatch.color }} />;
  }
  if (swatch.kind === 'line') {
    return <span aria-hidden className="inline-block h-0 w-4 shrink-0 border-t-2" style={{ borderColor: swatch.color }} />;
  }
  if (swatch.kind === 'fill') {
    return (
      <span
        aria-hidden
        className="inline-block h-3 w-4 shrink-0 rounded-tag border border-ink/40 opacity-75"
        style={{ backgroundColor: swatch.color, borderColor: swatch.borderColor }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className="inline-block h-3 w-6 shrink-0 rounded-tag border border-ink/40"
      style={{ background: `linear-gradient(to right, ${swatch.stops.join(', ')})` }}
    />
  );
}

const rowClass =
  'flex min-h-8 w-full items-center gap-2 rounded-control px-1.5 py-0 text-left transition-colors squircle hover:bg-surface/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light';

function ControlRow({
  kind,
  row,
  label,
  checked,
  onSelect,
  indent = false,
}: {
  kind: 'checkbox' | 'radio';
  row?: WeatherLegendRow;
  label?: string;
  checked: boolean;
  onSelect: () => void;
  indent?: boolean;
}) {
  const loading = row?.loading ?? false;
  const mark = kind === 'radio' ? 'rounded-full' : 'rounded-tag squircle';
  return (
    <button
      type="button"
      role={kind}
      aria-checked={checked}
      aria-busy={loading || undefined}
      disabled={loading}
      onClick={onSelect}
      className={`${rowClass} ${indent ? 'pl-6' : ''} ${loading ? 'cursor-wait opacity-70' : 'cursor-pointer'}`}
    >
      <span
        aria-hidden
        className={`flex h-4 w-4 shrink-0 items-center justify-center border-2 ${mark} ${
          checked ? 'border-brand bg-brand text-on-dark' : 'border-bevel-dark bg-surface text-transparent'
        }`}
      >
        {checked ? (kind === 'radio' ? <span className="h-1.5 w-1.5 rounded-full bg-surface" /> : <CheckIcon />) : null}
      </span>
      {row ? <Swatch swatch={row.swatch} /> : null}
      <span className="min-w-0 flex-1 text-caption leading-snug text-ink [overflow-wrap:anywhere]">{label ?? row?.label}</span>
      {loading ? (
        <span className="ml-auto shrink-0 text-caption tabular-nums text-ink-3">…</span>
      ) : row?.count !== undefined ? (
        <span className="ml-auto shrink-0 text-caption font-bold tabular-nums text-ink-3">{row.count}</span>
      ) : null}
    </button>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <p className="px-1.5 pb-0.5 pt-2 text-caption font-bold uppercase tracking-caps text-ink-2">{children}</p>;
}

/** A section where exactly one choice is on (or none). It folds up to show what is picked. */
function ChooseOne({
  title,
  rows,
  noneLabel,
  defaultOpen,
  onPick,
  footer,
  groups,
}: {
  title: string;
  rows: WeatherLegendRow[];
  noneLabel: string;
  defaultOpen: boolean;
  onPick: (id: string | null) => void;
  footer?: ReactNode;
  /** Small headings to split the rows under. A row not in any group is listed last without a heading. */
  groups?: { title: string; ids: readonly string[] }[];
}) {
  const picked = rows.find((row) => row.checked) ?? null;
  return (
    <details open={defaultOpen || undefined} className="group border-t border-hairline">
      <summary className="flex min-h-8 cursor-pointer list-none items-center gap-2 px-1.5 text-caption text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light">
        <span className="font-bold uppercase tracking-caps text-ink-2">{title}</span>
        <span className="min-w-0 flex-1 truncate text-right font-bold">{picked ? picked.label : noneLabel}</span>
        <span aria-hidden className="text-ink-3 transition-transform group-open:rotate-90">›</span>
      </summary>
      <div role="radiogroup" aria-label={title} className="flex flex-col pb-1">
        <ControlRow kind="radio" label={noneLabel} checked={picked === null} onSelect={() => onPick(null)} />
        {groups
          ? groups.map((group) => (
              <div key={group.title} role="group" aria-label={group.title} className="flex flex-col">
                <p className="px-1.5 pb-0.5 pt-1.5 text-caption font-bold text-ink-3">{group.title}</p>
                {rows
                  .filter((row) => group.ids.includes(row.id))
                  .map((row) => (
                    <ControlRow key={row.id} kind="radio" row={row} checked={row.checked} onSelect={() => onPick(row.id)} />
                  ))}
              </div>
            ))
          : rows.map((row) => (
              <ControlRow key={row.id} kind="radio" row={row} checked={row.checked} onSelect={() => onPick(row.id)} />
            ))}
        {footer}
      </div>
    </details>
  );
}

export type WeatherMapLegendProps = {
  sections: WeatherLegendSections;
  onTogglePoint: (id: string) => void;
  onToggleStationType: (id: string) => void;
  onPickArea: (id: string | null) => void;
  onPickBackground: (id: string | null) => void;
  /** Whether the radar loop is playing, and the button that pauses or plays it. */
  radarLoop: boolean;
  onToggleRadarLoop: () => void;
  /** Source notes behind the (i) button. */
  notes?: ReactNode;
  /** Layers that did not load, one line each. */
  errors?: string[];
  /** Controlled by `useMapOverlayPanels` so the Legend and Layers panels follow the overlay rules. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * The weather map's legend, for the overlay layout's `legend` slot. Three kinds of control: points you tap (any
 * number), one shaded area, and one background picture. Same chip and card as the other maps' legends.
 */
export function WeatherMapLegend({
  sections,
  onTogglePoint,
  onToggleStationType,
  onPickArea,
  onPickBackground,
  radarLoop,
  onToggleRadarLoop,
  notes,
  errors = [],
  open,
  onOpenChange,
}: WeatherMapLegendProps) {
  const isMobile = useMediaQuery('(max-width: 767px)', false);
  const [notesOpen, setNotesOpen] = useState(false);
  const stationsOn = sections.points.some((row) => row.id === 'stations' && row.checked);
  const background = sections.backgrounds.find((row) => row.checked) ?? null;

  const card = open ? (
    <section
      aria-label="Weather map legend"
      className="ui-panel map-panel ui-sheet-in flex max-h-[min(50vh,22rem)] w-[min(19rem,100%)] flex-col overflow-hidden md:max-h-[min(65vh,30rem)]"
    >
      <header className="flex shrink-0 items-center justify-between gap-1 border-b border-hairline bg-surface-cream px-2 py-1">
        <p className="min-w-0 truncate text-caption font-bold uppercase tracking-caps text-ink">Legend</p>
        <div className="flex shrink-0 items-center gap-1">
          {notes ? (
            <button
              type="button"
              aria-label="Legend source notes"
              aria-expanded={notesOpen}
              onClick={() => setNotesOpen((prev) => !prev)}
              className={`btn ui-press map-ctrl flex items-center justify-center text-ink ${notesOpen ? 'btn-yellow' : ''}`}
            >
              <InfoIcon />
            </button>
          ) : null}
          <button
            type="button"
            aria-label="Collapse legend"
            onClick={() => onOpenChange(false)}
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

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 py-0.5">
        <SectionTitle>Points you tap</SectionTitle>
        <div className="flex flex-col">
          {sections.points.map((row) => (
            <div key={row.id}>
              <ControlRow kind="checkbox" row={row} checked={row.checked} onSelect={() => onTogglePoint(row.id)} />
              {row.id === 'stations' && stationsOn ? (
                <div role="group" aria-label="Station types" className="flex flex-col">
                  {sections.stationTypes.map((type) => (
                    <ControlRow key={type.id} kind="checkbox" row={type} checked={type.checked} indent onSelect={() => onToggleStationType(type.id)} />
                  ))}
                </div>
              ) : null}
            </div>
          ))}
        </div>

        <ChooseOne
          title="Shaded area"
          rows={sections.areas}
          noneLabel="None"
          defaultOpen={false}
          onPick={onPickArea}
        />
        <ChooseOne
          title="Background picture"
          rows={sections.backgrounds}
          noneLabel="None"
          defaultOpen={false}
          onPick={onPickBackground}
          groups={WEATHER_BACKGROUND_GROUPS}
          footer={
            background && weatherRasterTiles(background.id) ? (
              <p className="px-1.5 pb-1 pt-1 text-caption leading-snug text-ink-2">
                {background.id === 'imagery:radar' ? (
                  <>
                    Last hour, newest last.{' '}
                    <button type="button" onClick={onToggleRadarLoop} className="font-bold underline underline-offset-2">
                      {radarLoop ? 'Pause loop' : 'Play loop'}
                    </button>
                    {'. '}
                  </>
                ) : null}
                {weatherRasterTiles(background.id)?.kind === 'forecast'
                  ? 'Forecast from the National Weather Service for the newest run, drawn under the pins. '
                  : weatherRasterTiles(background.id)?.kind === 'model'
                    ? 'Computer model forecast for this hour, drawn under the pins. It only shows colour where the model has something to show. '
                    : 'Live picture from NOAA, drawn under the pins. '}
                Full loops are on the{' '}
                <Link href="/weather/radar" className="font-bold underline underline-offset-2">Radar page</Link>.
              </p>
            ) : background ? (
              <p className="px-1.5 pb-1 pt-1 text-caption leading-snug text-ink-2">
                This picture is only published as a flat image, so it can&apos;t be drawn on the map.{' '}
                <Link href="/weather/radar" className="font-bold underline underline-offset-2">See it on the Radar page</Link>.
              </p>
            ) : null
          }
        />
      </div>

      {errors.length > 0 ? (
        <p className="shrink-0 border-t border-hairline bg-surface-cream px-2.5 py-1.5 text-caption text-ink-2">{errors.join(' ')}</p>
      ) : null}
    </section>
  ) : null;

  const chip = (
    <button
      type="button"
      aria-expanded={open}
      aria-label={open ? 'Close legend' : 'Open legend'}
      onClick={() => onOpenChange(!open)}
      className={`btn ui-press map-chip gap-1.5 text-ink ${open ? 'btn-yellow' : ''}`}
    >
      <LegendIcon />
      <span>Legend</span>
    </button>
  );

  return (
    <div className="flex min-h-0 max-w-full flex-col items-start gap-1.5">
      {card}
      {isMobile || !open ? chip : null}
    </div>
  );
}
