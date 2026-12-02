'use client';

import type { ReactNode, RefObject } from 'react';
import { LayersIcon } from '@/components/hub/Icons';
import { chipClass } from '@/components/hub/Button';
import { BASEMAP_LABELS, type BasemapId } from '@/lib/map';
import type { MapLayersLegendSection } from '@/lib/maps/layers-panel';
import type { MapLegendGroupId } from '@/lib/map-object/types';
import { useMediaQuery } from '@/lib/use-media-query';
import { useMapLayersMenu } from './useMapLayersMenu';

export type MapLayersPanelProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  anchorRef: RefObject<HTMLDivElement | null>;
  basemap: BasemapId;
  onBasemapChange: (next: BasemapId) => void;
  basemapOptions: readonly BasemapId[];
  sections: MapLayersLegendSection[];
  onLegendToggle: (id: MapLegendGroupId) => void;
  legendTitle?: string;
  loadingIds?: ReadonlySet<MapLegendGroupId>;
  footer?: ReactNode;
  trailingControls?: ReactNode;
  closeOnBasemapPick?: boolean;
  className?: string;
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

export function MapLayersPanel({
  open,
  onOpenChange,
  anchorRef,
  basemap,
  onBasemapChange,
  basemapOptions,
  sections,
  onLegendToggle,
  legendTitle,
  loadingIds,
  footer,
  trailingControls,
  closeOnBasemapPick = true,
  className = 'absolute right-2.5 top-[10.25rem] z-10 flex flex-col items-end gap-2',
}: MapLayersPanelProps) {
  const isMobile = useMediaQuery('(max-width: 767px)', false);
  useMapLayersMenu(open, onOpenChange, anchorRef);

  const hasLegend = sections.some((section) => section.toggles.length > 0);
  const panelClass = isMobile
    ? 'ui-panel ui-sheet-in fixed inset-x-3 z-30 flex max-h-[min(72vh,32rem)] min-w-0 flex-col gap-1 overflow-hidden p-1 shadow-panel'
    : 'ui-panel ui-sheet-in absolute right-full top-0 z-20 mr-2 flex max-h-[min(70vh,28rem)] min-w-40 max-w-[min(18rem,85vw)] flex-col gap-1 overflow-hidden p-1';

  const panelStyle = isMobile
    ? { bottom: 'calc(env(safe-area-inset-bottom) + 5.5rem)' }
    : undefined;

  return (
    <div ref={anchorRef} className={className}>
      <div className="relative">
        <button
          type="button"
          aria-label="Map layers"
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => onOpenChange(!open)}
          className={`btn ui-press flex h-11 w-11 items-center justify-center !p-0 text-ink ${open ? 'btn-yellow' : ''}`}
        >
          <LayersIcon className="h-5 w-5" />
        </button>
        {open ? (
          <div
            role="menu"
            aria-label="Map layers"
            className={panelClass}
            style={panelStyle}
          >
            <div className="shrink-0">
              <p className="px-2 pb-1 text-caption font-bold uppercase text-ink-3">Base map</p>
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
                  className={`btn flex min-h-11 shrink-0 items-center !px-3 !py-0 text-left text-sm font-bold uppercase ${basemap === id ? 'btn-yellow' : 'text-ink'}`}
                >
                  {BASEMAP_LABELS[id]}
                </button>
              ))}
            </div>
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
          </div>
        ) : null}
      </div>
      {trailingControls}
    </div>
  );
}