'use client';

import type { ReactNode } from 'react';
import type { UnifiedLegendTopicSection } from '@/lib/maps/unified-map-legend-layout';
import type { MapLegendRowBase, MapLegendSwatch } from '@/lib/maps/map-legend';
import { mapLegendGlyphForRow } from '@/lib/maps/map-legend-icon';
import { LegendControl, MapLegendShell } from './MapLegendShell';

export type UnifiedMapLegendRow = MapLegendRowBase<ReactNode | MapLegendSwatch>;

export function UnifiedMapLegend({
  topics,
  title = 'Legend',
  notes,
  extraControls,
  open,
  onOpenChange,
  onToggle,
  ariaLabel = 'Map legend',
}: {
  topics: readonly UnifiedLegendTopicSection[];
  title?: string;
  notes?: ReactNode;
  extraControls?: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToggle: (id: string) => void;
  ariaLabel?: string;
}) {
  const hasRows = topics.some((topic) => topic.types.some((type) => type.rows.length > 0));
  if (!hasRows && !extraControls && !notes) return null;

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
      <div className="flex flex-col">
        {topics.map((topic, topicIndex) => (
          <div key={topic.id}>
            <p
              className={`px-2 pb-1 text-caption font-bold uppercase text-ink-3${topicIndex > 0 ? ' pt-2' : ''}`}
            >
              {topic.label}
            </p>
            {topic.types.map((type) => (
              <div key={`${topic.id}-${type.id}`}>
                <p className="px-2 pb-0.5 pt-1 text-caption font-bold text-ink-2">{type.label}</p>
                {type.rows.map((row) => {
                  const hasIcon = mapLegendGlyphForRow(row.id) != null;
                  return (
                    <LegendControl
                      key={row.id}
                      checked={row.checked}
                      loading={row.loading}
                      swatch={hasIcon ? undefined : row.swatch}
                      rowId={hasIcon ? row.id : undefined}
                      label={row.label}
                      count={row.count}
                      ariaLabel={`${row.checked ? 'Hide' : 'Show'} ${row.label}`}
                      onSelect={() => onToggle(row.id)}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        ))}
      </div>
    </MapLegendShell>
  );
}