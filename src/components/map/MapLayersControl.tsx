'use client';

import type { ReactNode, RefObject } from 'react';
import { LayersIcon } from '@/components/hub/Icons';
import { chipClass } from '@/components/hub/Button';
import { BASEMAP_LABELS, type BasemapId } from '@/lib/map';
import { MAP_LEGEND_SECTION_LABEL, OUTDOOR_BASEMAP_IDS } from '@/lib/map-object/layers-menu';
import type { MapLegendGroupId, MapLegendToggle } from '@/lib/map-object/types';

export type MapLayersControlProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Attach to the wrapper that contains the menu button (for outside-click close). */
  menuRef: RefObject<HTMLDivElement | null>;
  basemap: BasemapId;
  onBasemapChange: (next: BasemapId) => void;
  /** Defaults to satellite / topo / hybrid. Community map passes full `BASEMAPS`. */
  basemapOptions?: readonly BasemapId[];
  /** Close the menu after picking a basemap (community map behavior). */
  closeOnBasemapPick?: boolean;
  legend: MapLegendToggle[];
  onLegendToggle: (id: MapLegendGroupId) => void;
  legendSectionLabel?: string;
  legendLoadingIds?: ReadonlySet<MapLegendGroupId>;
  footer?: ReactNode;
  /** Extra buttons stacked under the layers button (e.g. 3D). */
  trailingControls?: ReactNode;
  className?: string;
};

export function MapLayersControl({
  open,
  onOpenChange,
  menuRef,
  basemap,
  onBasemapChange,
  basemapOptions = OUTDOOR_BASEMAP_IDS,
  closeOnBasemapPick = true,
  legend,
  onLegendToggle,
  legendSectionLabel = MAP_LEGEND_SECTION_LABEL,
  legendLoadingIds,
  footer,
  trailingControls,
  className = 'absolute right-2.5 top-[10.25rem] z-10 flex flex-col items-end gap-2',
}: MapLayersControlProps) {
  return (
    <div ref={menuRef} className={className}>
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
            className="ui-panel ui-sheet-in absolute right-full top-0 z-20 mr-2 flex max-h-[min(70vh,28rem)] min-w-40 max-w-[min(18rem,85vw)] flex-col gap-1 overflow-y-auto p-1"
          >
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
            {legend.length > 0 ? (
              <div className="mt-1 shrink-0 border-t border-hairline pt-1">
                <p className="px-2 pb-1 text-caption font-bold uppercase text-ink-3">{legendSectionLabel}</p>
                {legend.map((toggle) => {
                  const loading = legendLoadingIds?.has(toggle.id);
                  return (
                    <button
                      key={toggle.id}
                      type="button"
                      role="menuitemcheckbox"
                      aria-checked={toggle.enabled}
                      aria-busy={loading || undefined}
                      disabled={loading}
                      onClick={() => onLegendToggle(toggle.id)}
                      className={`${chipClass(toggle.enabled)} m-0.5 !min-h-9 w-[calc(100%-0.25rem)] justify-between !px-2.5 text-left text-caption normal-case ${loading ? 'opacity-70' : ''}`}
                    >
                      <span className="truncate">{toggle.label}</span>
                      <span className="ml-2 shrink-0 tabular-nums">
                        {loading ? '…' : toggle.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
            {footer ? <div className="shrink-0 border-t border-hairline pt-1">{footer}</div> : null}
          </div>
        ) : null}
      </div>
      {trailingControls}
    </div>
  );
}