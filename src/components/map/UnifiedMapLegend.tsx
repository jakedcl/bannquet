'use client';

import { Fragment, useCallback, useMemo, useState, type ReactNode } from 'react';
import type { UnifiedLegendTopicSection } from '@/lib/maps/unified-map-legend-layout';
import type { MapLegendRowBase, MapLegendSwatch } from '@/lib/maps/map-legend';
import { mapLegendGlyphForRow } from '@/lib/maps/map-legend-icon';
import { UNIFIED_MAP_LEGEND_ID } from '@/lib/maps/unified-map-legend';
import { LegendControl, MapLegendShell } from './MapLegendShell';
import { MapLegendMore } from './MapLegendMore';

export type UnifiedMapLegendRow = MapLegendRowBase<ReactNode | MapLegendSwatch> & {
  selectionKind?: 'checkbox' | 'radio';
  detail?: string;
  hint?: string;
  iconRowId?: string;
  iconMemberIds?: readonly string[];
};

const WEATHER_BG_ROW_IDS = new Set([
  'imagery:radar',
  'imagery:satellite',
  'imagery:rain-24h',
  'imagery:nohrsc',
  'imagery:smoke',
]);

function LegendDisclosure({
  id,
  label,
  headingClassName,
  children,
}: {
  id: string;
  label: ReactNode;
  headingClassName: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(true);
  const headingId = `legend-heading-${id}`;
  const panelId = `legend-panel-${id}`;
  const toggle = useCallback(() => setOpen((value) => !value), []);

  return (
    <div className="min-w-0">
      <button
        type="button"
        className={`flex min-h-8 w-full items-center gap-1.5 rounded-control px-1.5 py-0.5 text-left squircle hover:bg-surface/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light ${headingClassName}`}
        aria-expanded={open}
        aria-controls={panelId}
        id={headingId}
        onClick={toggle}
      >
        <span
          aria-hidden
          className={`inline-flex h-4 w-4 shrink-0 items-center justify-center text-caption text-ink-2 transition-transform duration-150 ${open ? 'rotate-0' : '-rotate-90'}`}
        >
          ▼
        </span>
        <span className="min-w-0 flex-1">{label}</span>
      </button>
      {open ? (
        <div id={panelId} role="region" aria-labelledby={headingId}>
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function UnifiedMapLegend({
  topics,
  moreRows = [],
  title = 'Legend',
  notes,
  extraControls,
  open,
  onOpenChange,
  onToggle,
  ariaLabel = 'Map legend',
}: {
  topics: readonly UnifiedLegendTopicSection[];
  moreRows?: readonly UnifiedMapLegendRow[];
  title?: string;
  notes?: ReactNode;
  extraControls?: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToggle: (id: string) => void;
  ariaLabel?: string;
}) {
  const hasRows = topics.some((topic) => topic.rows.length > 0) || moreRows.length > 0;

  const renderRow = useCallback(
    (row: UnifiedMapLegendRow) => {
      const iconRowId = row.iconRowId ?? row.id;
      const hasIcon = mapLegendGlyphForRow(iconRowId) != null;
      const structuredSwatch =
        typeof row.swatch === 'object' && row.swatch !== null && 'kind' in row.swatch ? row.swatch : undefined;
      return (
        <LegendControl
          key={row.id}
          kind={row.selectionKind ?? 'checkbox'}
          checked={row.checked}
          loading={row.loading}
          swatch={hasIcon ? structuredSwatch : row.swatch}
          rowId={hasIcon ? iconRowId : undefined}
          iconMemberIds={row.iconMemberIds}
          label={row.label}
          detail={row.detail}
          hint={row.hint}
          count={row.count}
          ariaLabel={`${row.checked ? 'Hide' : 'Show'} ${row.label}`}
          onSelect={() => onToggle(row.id)}
        />
      );
    },
    [onToggle],
  );

  const topicSections = useMemo(
    () =>
      topics.map((topic, topicIndex) => (
        <LegendDisclosure
          key={topic.id}
          id={`topic-${topic.id}`}
          headingClassName={`text-caption font-bold uppercase text-ink-3${topicIndex > 0 ? ' pt-1' : ''}`}
          label={topic.label}
        >
          <div className="flex flex-col gap-0.5">
            {topic.rows.map((row) => {
              const showBgHeading =
                topic.backgroundPicturesLabel && WEATHER_BG_ROW_IDS.has(row.id) && row.id === 'imagery:radar';
              return (
                <Fragment key={row.id}>
                  {showBgHeading ? (
                    <p className="px-1.5 pt-2 text-caption font-bold text-ink-2">{topic.backgroundPicturesLabel}</p>
                  ) : null}
                  {renderRow(row)}
                </Fragment>
              );
            })}
          </div>
        </LegendDisclosure>
      )),
    [topics, renderRow],
  );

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
      <div className="flex flex-col gap-0.5">
        {topicSections}
        {moreRows.length > 0 ? (
          <MapLegendMore mapId={UNIFIED_MAP_LEGEND_ID} count={moreRows.length}>
            <div className="flex flex-col gap-0.5">{moreRows.map((row) => renderRow(row))}</div>
          </MapLegendMore>
        ) : null}
      </div>
    </MapLegendShell>
  );
}