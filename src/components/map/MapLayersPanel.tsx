'use client';

import type { ReactNode } from 'react';
import { LayersIcon } from '@/components/hub/Icons';
import { chipClass } from '@/components/hub/Button';
import { BASEMAP_LABELS, type BasemapId } from '@/lib/maps/map';
import type { MapLayersLegendSection } from '@/lib/maps/layers-panel';
import type { MapLegendGroupId } from '@/lib/maps/objects/types';

export type MapLayersPanelProps = {
  onOpenChange: (open: boolean) => void;
  basemap: BasemapId;
  onBasemapChange: (next: BasemapId) => void;
  basemapOptions: readonly BasemapId[];
  sections: MapLayersLegendSection[];
  onLegendToggle: (id: MapLegendGroupId) => void;
  legendTitle?: string;
  loadingIds?: ReadonlySet<MapLegendGroupId>;
  footer?: ReactNode;
  closeOnBasemapPick?: boolean;
};

function ToggleRow({
  toggle,
  loading,
  onToggle,
}: {
  toggle: MapLayersLegendSection['toggles'][number];
  loading?: boolean;
  onToggle: (id: MapLegendGroupId) => void;
}) {
  return (
    <button
      key={toggle.id}
      type="button"
      role="menuitemcheckbox"
      aria-checked={toggle.enabled}
      aria-busy={loading || undefined}
      disabled={loading}
      onClick={() => onToggle(toggle.id)}
      className={`${chipClass(toggle.enabled)} m-0.5 !min-h-9 justify-between !px-2.5 text-left text-caption normal-case ${toggle.sub ? 'ml-2 w-[calc(100%-0.5rem)]' : 'w-[calc(100%-0.25rem)]'} ${loading ? 'opacity-70' : ''}`}
    >
      <span className="truncate">{toggle.label}</span>
      <span className="ml-2 shrink-0 tabular-nums">{loading ? '…' : toggle.count ?? '—'}</span>
    </button>
  );
}

function LegendSections({
  sections,
  loadingIds,
  onLegendToggle,
}: {
  sections: MapLayersLegendSection[];
  loadingIds?: ReadonlySet<MapLegendGroupId>;
  onLegendToggle: (id: MapLegendGroupId) => void;
}) {
  if (sections.length === 0) return null;
  return (
    <div className="mt-1 flex min-h-0 shrink flex-col gap-1 border-t border-hairline pt-1">
      {sections.map((section) => {
        const body = (
          <div className="flex flex-col gap-0.5 pb-0.5 pt-0.5">
            {section.toggles.map((toggle) => (
              <ToggleRow
                key={toggle.id}
                toggle={toggle}
                loading={loadingIds?.has(toggle.id)}
                onToggle={onLegendToggle}
              />
            ))}
          </div>
        );
        if (!section.collapsible) {
          return (
            <div key={section.id} className="px-0.5">
              <p className="px-2 pb-1 text-caption font-bold uppercase text-ink-3">{section.label}</p>
              {body}
            </div>
          );
        }
        return (
          <details
            key={section.id}
            open={section.defaultOpen}
            className="rounded-panel border border-hairline bg-surface/50 px-1 py-0.5"
          >
            <summary className="cursor-pointer list-none px-1 py-0.5 text-caption font-bold uppercase text-ink [&::-webkit-details-marker]:hidden">
              {section.label}
            </summary>
            {body}
          </details>
        );
      })}
    </div>
  );
}

/** The Layers button for the `controls` slot. The panel itself goes in the `layersPanel` slot. */
export function MapLayersButton({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <button
      type="button"
      data-map-layers
      aria-label="Map layers"
      aria-expanded={open}
      aria-haspopup="menu"
      onClick={() => onOpenChange(!open)}
      className={`btn ui-press map-ctrl flex items-center justify-center text-ink ${open ? 'btn-yellow' : ''}`}
    >
      <LayersIcon className="h-[1.125rem] w-[1.125rem]" />
    </button>
  );
}

/** The open Layers panel (render only while open). Base map as one compact row; legend toggles below. */
export function MapLayersPanelCard({
  onOpenChange,
  basemap,
  onBasemapChange,
  basemapOptions,
  sections,
  onLegendToggle,
  legendTitle,
  loadingIds,
  footer,
  closeOnBasemapPick = true,
}: MapLayersPanelProps) {
  const hasLegend = sections.some((section) => section.toggles.length > 0);
  return (
    <div
      data-map-layers
      role="menu"
      aria-label="Map layers"
      className="ui-panel map-panel ui-sheet-in flex max-h-full w-full min-w-0 flex-col gap-1 overflow-hidden p-1.5 md:max-h-[min(70vh,28rem)] md:w-60"
    >
      <div className="shrink-0">
        <p className="px-1 pb-1 text-caption font-bold uppercase text-ink-3">Base map</p>
        <div className="flex gap-1 md:flex-col">
          {basemapOptions.map((id) => (
            <button
              key={id}
              type="button"
              role="menuitemradio"
              aria-checked={basemap === id}
              onClick={() => {
                onBasemapChange(id);
                if (closeOnBasemapPick) onOpenChange(false);
              }}
              className={`btn flex min-h-9 min-w-0 flex-1 shrink-0 items-center !px-2 !py-0 text-caption font-bold uppercase md:flex-none md:!justify-start md:!px-3 ${basemap === id ? 'btn-yellow' : 'text-ink'}`}
            >
              {BASEMAP_LABELS[id]}
            </button>
          ))}
        </div>
      </div>
      {hasLegend || footer ? (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {hasLegend ? (
            <>
              {legendTitle ? (
                <p className="px-2 pt-1 text-caption font-bold uppercase text-ink-3">{legendTitle}</p>
              ) : null}
              <LegendSections sections={sections} loadingIds={loadingIds} onLegendToggle={onLegendToggle} />
            </>
          ) : null}
          {footer ? <div className="shrink-0 border-t border-hairline pt-1">{footer}</div> : null}
        </div>
      ) : null}
    </div>
  );
}
