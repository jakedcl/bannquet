'use client';

import type { ReactNode } from 'react';
import {
  flattenMapLegendRows,
  type MapLegendGroupSpec,
  type MapLegendRowBase,
  type MapLegendSwatch,
} from '@/lib/maps/map-legend';
import { LegendControl, MapLegendShell } from './MapLegendShell';

export type MapLegendRow = MapLegendRowBase<ReactNode | MapLegendSwatch>;

export type MapLegendProps = {
  rows: readonly MapLegendRow[];
  onToggle: (id: string) => void;
  groups?: readonly MapLegendGroupSpec[];
  title?: string;
  notes?: ReactNode;
  extraControls?: ReactNode;
  /** Controlled by `useMapOverlayPanels` so the Legend and Layers panels follow the overlay rules. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ariaLabel?: string;
};

/** The community, fishing and backcountry legends: a list of check rows in the shared chip and card. */
export function MapLegend({
  rows,
  onToggle,
  groups,
  title = 'Legend',
  notes,
  extraControls,
  open,
  onOpenChange,
  ariaLabel = 'Map legend',
}: MapLegendProps) {
  const flatRows = flattenMapLegendRows(rows, groups);
  if (flatRows.length === 0 && !extraControls && !notes) return null;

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
      {flatRows.length > 0 ? (
        <div className="flex flex-col">
          {flatRows.map((row) => (
            <div key={row.id} className={row.indent ? 'pl-5' : undefined}>
              <LegendControl
                checked={row.checked}
                loading={row.loading}
                swatch={row.swatch}
                label={row.label}
                count={row.count}
                onSelect={() => onToggle(row.id)}
              />
            </div>
          ))}
        </div>
      ) : null}
    </MapLegendShell>
  );
}
