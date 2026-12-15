'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { MapLegendMore } from '@/components/map/MapLegendMore';
import { LegendControl, MapLegendShell } from '@/components/map/MapLegendShell';
import { splitLegendRowsByMore } from '@/lib/maps/map-legend-more';
import {
  WEATHER_BACKGROUND_GROUPS,
  WEATHER_MAP_LEGEND_ID,
  type WeatherLegendRow,
  type WeatherLegendSections,
} from '@/lib/maps/weather-map-legend';
import { weatherRasterTiles } from '@/lib/maps/weather-raster-tiles';

/** A weather row (or a bare "None" choice) as a shared legend control. */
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
  return (
    <LegendControl
      kind={kind}
      checked={checked}
      loading={row?.loading}
      swatch={row?.swatch}
      rowId={row?.id}
      label={label ?? row?.label}
      count={row?.count}
      indent={indent}
      onSelect={onSelect}
    />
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
  moreRows = [],
}: {
  title: string;
  rows: WeatherLegendRow[];
  noneLabel: string;
  defaultOpen: boolean;
  onPick: (id: string | null) => void;
  footer?: ReactNode;
  groups?: { title: string; ids: readonly string[] }[];
  moreRows?: WeatherLegendRow[];
}) {
  const allRows = [...rows, ...moreRows];
  const picked = allRows.find((row) => row.checked) ?? null;
  const pickedInMore = picked != null && moreRows.some((row) => row.id === picked.id);
  const summaryLabel = picked ? (pickedInMore ? `More: ${picked.label}` : picked.label) : noneLabel;

  const renderRows = (list: WeatherLegendRow[]) =>
    groups
      ? groups.map((group) => (
          <div key={group.title} role="group" aria-label={group.title} className="flex flex-col">
            <p className="px-1.5 pb-0.5 pt-1.5 text-caption font-bold text-ink-3">{group.title}</p>
            {list
              .filter((row) => group.ids.includes(row.id))
              .map((row) => (
                <ControlRow key={row.id} kind="radio" row={row} checked={row.checked} onSelect={() => onPick(row.id)} />
              ))}
          </div>
        ))
      : list.map((row) => (
          <ControlRow key={row.id} kind="radio" row={row} checked={row.checked} onSelect={() => onPick(row.id)} />
        ));

  return (
    <details open={defaultOpen || undefined} className="group border-t border-hairline">
      <summary className="flex min-h-8 cursor-pointer list-none items-center gap-2 px-1.5 text-caption text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light">
        <span className="font-bold uppercase tracking-caps text-ink-2">{title}</span>
        <span className="min-w-0 flex-1 truncate text-right font-bold">{summaryLabel}</span>
        <span aria-hidden className="text-ink-3 transition-transform group-open:rotate-90">›</span>
      </summary>
      <div role="radiogroup" aria-label={title} className="flex flex-col pb-1">
        <ControlRow kind="radio" label={noneLabel} checked={picked === null} onSelect={() => onPick(null)} />
        {renderRows(rows)}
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
  radarLoop: boolean;
  onToggleRadarLoop: () => void;
  notes?: ReactNode;
  errors?: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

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
  const backgroundId = sections.backgrounds.find((row) => row.checked)?.id ?? null;
  const backgroundTiles = weatherRasterTiles(backgroundId);

  const stationSplit = splitLegendRowsByMore(sections.stations);
  const pointSplit = splitLegendRowsByMore(sections.points);
  const areaSplit = splitLegendRowsByMore(sections.areas);
  const backgroundSplit = splitLegendRowsByMore(sections.backgrounds);

  const moreCount =
    stationSplit.more.length +
    pointSplit.more.length +
    areaSplit.more.length +
    backgroundSplit.more.length;

  const moreGroupHead = 'px-1.5 pb-0.5 pt-2 text-caption font-bold uppercase tracking-caps text-ink-2 first:pt-1';

  return (
    <MapLegendShell
      open={open}
      onOpenChange={onOpenChange}
      ariaLabel="Weather map legend"
      notes={notes}
      footer={
        errors.length > 0 ? (
          <p className="shrink-0 border-t border-hairline bg-surface-cream px-2.5 py-1.5 text-caption text-ink-2">{errors.join(' ')}</p>
        ) : null
      }
    >
      <section aria-label="Stations" className="flex flex-col">
        <SectionTitle>Stations</SectionTitle>
        {stationSplit.main.map((row) => (
          <div key={row.id}>
            <ControlRow kind="checkbox" row={row} checked={row.checked} indent={row.id === 'observations'} onSelect={() => onTogglePoint(row.id)} />
            {row.id === 'stations' && row.checked ? (
              <details className="group">
                <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-2 pl-6 pr-1.5 text-caption text-ink-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light">
                  <span>Weather station types</span>
                  <span aria-hidden className="text-ink-3 transition-transform group-open:rotate-90">›</span>
                </summary>
                <div role="group" aria-label="Weather station types" className="flex flex-col">
                  {sections.stationTypes.map((type) => (
                    <ControlRow key={type.id} kind="checkbox" row={type} checked={type.checked} indent onSelect={() => onToggleStationType(type.id)} />
                  ))}
                </div>
              </details>
            ) : null}
          </div>
        ))}
        <Link href="/map/fishing" className="flex min-h-8 items-center px-1.5 text-caption font-bold text-ink-2 underline underline-offset-2">
          Rivers and tides on the Fishing map
        </Link>
      </section>

      <section aria-label="Places and reports" className="flex flex-col border-t border-hairline">
        <SectionTitle>Places and reports</SectionTitle>
        {pointSplit.main.map((row) => (
          <ControlRow key={row.id} kind="checkbox" row={row} checked={row.checked} onSelect={() => onTogglePoint(row.id)} />
        ))}
      </section>

      <ChooseOne
        title="Shaded area"
        rows={areaSplit.main}
        moreRows={areaSplit.more}
        noneLabel="None"
        defaultOpen={false}
        onPick={onPickArea}
      />
      <ChooseOne
        title="Background picture"
        rows={backgroundSplit.main}
        moreRows={backgroundSplit.more}
        noneLabel="None"
        defaultOpen={false}
        onPick={onPickBackground}
        groups={WEATHER_BACKGROUND_GROUPS}
        footer={
          backgroundTiles ? (
            <p className="px-1.5 pb-1 pt-1 text-caption leading-snug text-ink-2">
              {backgroundId === 'imagery:radar' ? (
                <>
                  Last hour, newest last.{' '}
                  <button type="button" onClick={onToggleRadarLoop} className="font-bold underline underline-offset-2">
                    {radarLoop ? 'Pause loop' : 'Play loop'}
                  </button>
                  {'. '}
                </>
              ) : null}
              {backgroundTiles.kind === 'forecast'
                ? 'Forecast from the National Weather Service for the newest run, drawn under the pins. '
                : backgroundTiles.kind === 'model'
                  ? 'Computer model forecast for this hour, drawn under the pins. It only shows colour where the model has something to show. '
                  : 'Live picture from NOAA, drawn under the pins. '}
              Full loops are on the{' '}
              <Link href="/weather/radar" className="font-bold underline underline-offset-2">Radar page</Link>.
            </p>
          ) : null
        }
      />

      {moreCount > 0 ? (
        <MapLegendMore mapId={WEATHER_MAP_LEGEND_ID} count={moreCount}>
          {stationSplit.more.length > 0 ? (
            <>
              <p className={moreGroupHead}>Stations</p>
              {stationSplit.more.map((row) => (
                <ControlRow key={row.id} kind="checkbox" row={row} checked={row.checked} onSelect={() => onTogglePoint(row.id)} />
              ))}
            </>
          ) : null}
          {pointSplit.more.length > 0 ? (
            <>
              <p className={moreGroupHead}>Places and reports</p>
              {pointSplit.more.map((row) => (
                <ControlRow key={row.id} kind="checkbox" row={row} checked={row.checked} onSelect={() => onTogglePoint(row.id)} />
              ))}
            </>
          ) : null}
          {areaSplit.more.length > 0 ? (
            <div role="radiogroup" aria-label="Shaded area">
              <p className={moreGroupHead}>Shaded area</p>
              {areaSplit.more.map((row) => (
                <ControlRow key={row.id} kind="radio" row={row} checked={row.checked} onSelect={() => onPickArea(row.id)} />
              ))}
            </div>
          ) : null}
          {backgroundSplit.more.length > 0 ? (
            <div role="radiogroup" aria-label="Background picture">
              <p className={moreGroupHead}>Background picture</p>
              {WEATHER_BACKGROUND_GROUPS.map((group) => {
                const groupRows = backgroundSplit.more.filter((row) =>
                  (group.ids as readonly string[]).includes(row.id),
                );
                if (groupRows.length === 0) return null;
                return (
                  <div key={group.title} role="group" aria-label={group.title} className="flex flex-col">
                    <p className="px-1.5 pb-0.5 pt-1.5 text-caption font-bold text-ink-3">{group.title}</p>
                    {groupRows.map((row) => (
                      <ControlRow key={row.id} kind="radio" row={row} checked={row.checked} onSelect={() => onPickBackground(row.id)} />
                    ))}
                  </div>
                );
              })}
            </div>
          ) : null}
        </MapLegendMore>
      ) : null}
    </MapLegendShell>
  );
}