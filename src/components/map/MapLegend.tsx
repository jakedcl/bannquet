'use client';

import type { ReactNode } from 'react';
import {
  groupMapLegendRows,
  type MapLegendGroupSpec,
  type MapLegendRowBase,
  type MapLegendSwatch,
} from '@/lib/maps/map-legend';
import { splitLegendRowsByMore } from '@/lib/maps/map-legend-more';
import { LegendControl, MapLegendShell } from './MapLegendShell';
import { MapLegendMore } from './MapLegendMore';

export type MapLegendRow = MapLegendRowBase<ReactNode | MapLegendSwatch>;

export type MapLegendProps = {
  rows: readonly MapLegendRow[];
  onToggle: (id: string) => void;
  groups?: readonly MapLegendGroupSpec[];
  title?: string;
  notes?: ReactNode;
  extraControls?: ReactNode;
  /** For persisting the More section's open state (`bannquet:map-legend-more-open:<mapId>`). */
  mapId?: string;
  /** Controlled by `useMapOverlayPanels` so the Legend and Layers panels follow the overlay rules. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ariaLabel?: string;
};

function LegendRows({
  rows,
  onToggle,
}: {
  rows: readonly MapLegendRow[];
  onToggle: (id: string) => void;
}) {
  return (
    <>
      {rows.map((row) => (
        <div key={row.id} className={row.indent ? 'pl-5' : undefined}>
          <LegendControl
            checked={row.checked}
            loading={row.loading}
            swatch={row.swatch}
            rowId={row.id}
            label={row.label}
            count={row.count}
            onSelect={() => onToggle(row.id)}
          />
        </div>
      ))}
    </>
  );
}

/** The community, fishing and backcountry legends: a list of check rows in the shared chip and card. */
export function MapLegend({
  rows,
  onToggle,
  groups,
  title = 'Legend',
  notes,
  extraControls,
  mapId = 'map',
  open,
  onOpenChange,
  ariaLabel = 'Map legend',
}: MapLegendProps) {
  const { main, more } = splitLegendRowsByMore(rows);
  const mainSections = groups?.length ? groupMapLegendRows(main, groups) : null;
  const flatMain = mainSections ? null : main;
  const hasMain = mainSections ? mainSections.some((section) => section.rows.length > 0) : (flatMain?.length ?? 0) > 0;
  if (!hasMain && more.length === 0 && !extraControls && !notes) return null;

  return (
    <MapLegendShell
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      ariaLabel={ariaLabel}
      notes={notes}
      footer={
        extraControls ? (
          <div className="shrink-0 border-t border-hairline bg-surface-cream px-2.5 py-2">{extraControls}</div>
        ) : null
      }
    >
      {mainSections ? (
        <div className="flex flex-col">
          {mainSections.map((section, sectionIndex) =>
            section.rows.length === 0 ? null : (
              <div key={section.id}>
                {section.label ? (
                  <p
                    className={`px-2 pb-1 text-caption font-bold uppercase text-ink-3${sectionIndex > 0 ? ' pt-2' : ''}`}
                  >
                    {section.label}
                  </p>
                ) : null}
                <LegendRows rows={section.rows} onToggle={onToggle} />
              </div>
            ),
          )}
        </div>
      ) : flatMain && flatMain.length > 0 ? (
        <div className="flex flex-col">
          <LegendRows rows={flatMain} onToggle={onToggle} />
        </div>
      ) : null}
      {more.length > 0 ? (
        <MapLegendMore mapId={mapId} count={more.length}>
          <LegendRows rows={more} onToggle={onToggle} />
        </MapLegendMore>
      ) : null}
    </MapLegendShell>
  );
}