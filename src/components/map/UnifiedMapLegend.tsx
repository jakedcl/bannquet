'use client';

import { useCallback, useMemo, type ReactNode } from 'react';
import type { UnifiedLegendTopicSection } from '@/lib/maps/unified-map-legend-layout';
import { unifiedLegendTopicHasVisibleRows } from '@/lib/maps/unified-map-legend-layout';
import type { MapLegendRowBase, MapLegendSwatch } from '@/lib/maps/map-legend';
import { mapLegendGlyphForRow } from '@/lib/maps/map-legend-icon';
import { LegendControl, MapLegendShell } from './MapLegendShell';

export type UnifiedMapLegendRow = MapLegendRowBase<ReactNode | MapLegendSwatch> & {
  selectionKind?: 'checkbox' | 'radio';
  detail?: string;
  hint?: string;
  iconRowId?: string;
  iconMemberIds?: readonly string[];
};

function LegendTopicSection({
  topic,
  topicIndex,
  renderRow,
}: {
  topic: UnifiedLegendTopicSection;
  topicIndex: number;
  renderRow: (row: UnifiedMapLegendRow) => ReactNode;
}) {
  const headingId = `legend-topic-${topic.id}`;
  const hasSubsections = (topic.subsections?.length ?? 0) > 0;

  return (
    <section
      aria-labelledby={headingId}
      className={`min-w-0 ${topicIndex > 0 ? 'border-t border-hairline pt-2' : ''}`}
    >
      <h3
        id={headingId}
        className="px-1.5 pb-1 text-caption font-bold uppercase tracking-caps text-ink-2"
      >
        {topic.label}
      </h3>

      {hasSubsections ? (
        <div className="flex flex-col gap-2">
          {topic.subsections!.map((subsection, subsectionIndex) => (
            <div key={subsection.id} className="min-w-0">
              {subsectionIndex > 0 ? <LegendSubsectionDivider /> : null}
              <p
                className={`px-1.5 text-caption font-semibold text-ink ${subsection.id === 'weather-overlays' ? 'pb-0.5' : 'pb-0.5 pt-0.5'}`}
              >
                {subsection.label}
              </p>
              {subsection.id === 'weather-overlays' ? (
                <div className="flex flex-col gap-0.5 rounded-control bg-surface/60 px-0.5 py-1" role="radiogroup" aria-label="Map overlays">
                  {subsection.rows.map((row) => renderRow(row))}
                </div>
              ) : (
                <div className="flex flex-col gap-0.5">{subsection.rows.map((row) => renderRow(row))}</div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-0.5">{topic.rows.map((row) => renderRow(row))}</div>
      )}
    </section>
  );
}

function LegendSubsectionDivider() {
  return <div className="mx-1.5 my-0.5 border-t border-hairline" aria-hidden />;
}

export function UnifiedMapLegend({
  topics,
  title = 'Legend',
  notes,
  extraControls,
  open,
  onOpenChange,
  onToggle,
  ariaLabel = 'Map legend',
  embedded = false,
}: {
  topics: readonly UnifiedLegendTopicSection[];
  title?: string;
  notes?: ReactNode;
  extraControls?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onToggle: (id: string) => void;
  ariaLabel?: string;
  /** Plain list inside a sidebar — no floating chip or card. */
  embedded?: boolean;
}) {
  const hasRows = topics.some(unifiedLegendTopicHasVisibleRows);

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
      topics
        .filter(unifiedLegendTopicHasVisibleRows)
        .map((topic, topicIndex) => (
          <LegendTopicSection key={topic.id} topic={topic} topicIndex={topicIndex} renderRow={renderRow} />
        )),
    [topics, renderRow],
  );

  if (!hasRows && !extraControls && !notes) return null;

  const body = <div className="flex flex-col gap-1 pb-1">{topicSections}</div>;

  if (embedded) {
    return (
      <section aria-label={ariaLabel} className="min-w-0">
        <h2 className="px-1.5 pb-1 text-caption font-bold uppercase tracking-caps text-ink-2">{title}</h2>
        {body}
        {extraControls ? <div className="mt-2 border-t border-hairline pt-2">{extraControls}</div> : null}
        {notes ? (
          <details className="mt-2 text-caption text-ink-2">
            <summary className="cursor-pointer px-1.5 font-bold text-ink">Map notes</summary>
            <div className="mt-1 px-1.5">{notes}</div>
          </details>
        ) : null}
      </section>
    );
  }

  return (
    <MapLegendShell
      open={open ?? false}
      onOpenChange={onOpenChange ?? (() => {})}
      title={title}
      ariaLabel={ariaLabel}
      notes={notes}
      panelSize="tall"
      footer={
        extraControls ? (
          <div className="shrink-0 border-t border-hairline bg-surface-cream px-2.5 py-2">{extraControls}</div>
        ) : null
      }
    >
      {body}
    </MapLegendShell>
  );
}