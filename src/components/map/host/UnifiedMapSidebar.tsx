'use client';

import type { ReactNode } from 'react';
import { useCommandSearch } from '@/components/search/CommandSearchContext';
import { MapPresetBar } from '@/components/map/MapPresetBar';
import { UnifiedMapLegend } from '@/components/map/UnifiedMapLegend';
import { MapDetailContent } from '@/components/map/detail/MapDetailContent';
import { BASEMAP_LABELS, GROUP_MAP_BASEMAPS, type BasemapId } from '@/lib/maps/map';
import { isMapBaseMode, type MapBaseMode } from '@/lib/maps/map-base-mode';
import type { UnifiedLegendTopicSection } from '@/lib/maps/unified-map-legend-layout';
import type { MapDetailPayload } from '@/lib/maps/map-detail-types';

function SearchFieldButton() {
  const { setOpen } = useCommandSearch();
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="flex w-full min-w-0 items-center gap-2 rounded-control border border-hairline bg-surface-cream px-3 py-2.5 text-left text-caption text-ink-2 hover:bg-surface-gray focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light"
    >
      <span className="min-w-0 flex-1 truncate">Search map…</span>
      <kbd className="shrink-0 rounded border border-hairline bg-surface px-1.5 py-0.5 text-tag font-bold text-ink-2">
        ⌘K
      </kbd>
    </button>
  );
}

function BasemapPicker({
  basemap,
  onBasemapChange,
}: {
  basemap: MapBaseMode;
  onBasemapChange: (next: MapBaseMode) => void;
}) {
  return (
    <div role="group" aria-label="Basemap" className="flex flex-wrap gap-1.5">
      {GROUP_MAP_BASEMAPS.map((id) => {
        const on = basemap === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={on}
            onClick={() => {
              if (isMapBaseMode(id)) onBasemapChange(id);
            }}
            className={
              on
                ? 'rounded-control bg-surface-green px-2.5 py-1.5 text-caption font-bold text-ink-on-green'
                : 'rounded-control border border-hairline bg-surface-cream px-2.5 py-1.5 text-caption font-bold text-ink'
            }
          >
            {BASEMAP_LABELS[id as BasemapId]}
          </button>
        );
      })}
    </div>
  );
}

export function UnifiedMapSidebarBrowse({
  baseMode,
  onBasemapChange,
  legendTopics,
  legendNotes,
  radarLoop,
  onRadarLoopChange,
  showRadarLoop,
  layerErrors,
  onLegendToggle,
}: {
  baseMode: MapBaseMode;
  onBasemapChange: (next: MapBaseMode) => void;
  legendTopics: readonly UnifiedLegendTopicSection[];
  legendNotes?: ReactNode;
  radarLoop: boolean;
  onRadarLoopChange: (next: boolean) => void;
  showRadarLoop: boolean;
  layerErrors: string[];
  onLegendToggle: (id: string) => void;
}) {
  return (
    <div className="flex min-h-0 flex-col gap-4">
      <SearchFieldButton />
      <div>
        <h2 className="pb-1.5 text-caption font-bold uppercase tracking-caps text-ink-2">Presets</h2>
        <MapPresetBar />
      </div>
      <div>
        <h2 className="pb-1.5 text-caption font-bold uppercase tracking-caps text-ink-2">Basemap</h2>
        <BasemapPicker basemap={baseMode} onBasemapChange={onBasemapChange} />
      </div>
      <UnifiedMapLegend
        embedded
        topics={legendTopics}
        title="Layers"
        notes={legendNotes}
        onToggle={onLegendToggle}
        extraControls={
          showRadarLoop ? (
            <label className="flex items-center gap-2 text-caption font-bold">
              <input type="checkbox" checked={radarLoop} onChange={(event) => onRadarLoopChange(event.target.checked)} />
              Radar loop
            </label>
          ) : null
        }
      />
      {layerErrors.length > 0 ? (
        <p className="text-caption text-ink-2">{layerErrors.join(' · ')}</p>
      ) : null}
    </div>
  );
}

export function UnifiedMapSidebarDetail({
  payloads,
  onBack,
}: {
  payloads: readonly MapDetailPayload[];
  onBack: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-col">
      <button
        type="button"
        onClick={onBack}
        className="mb-2 flex min-h-11 w-full items-center gap-1 rounded-control px-2 text-left text-caption font-bold text-ink hover:bg-surface-cream"
      >
        <span aria-hidden>←</span> Back to layers
      </button>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <MapDetailContent payloads={payloads} />
      </div>
    </div>
  );
}

export function UnifiedMapSidebarCollapseButton({
  sidebarOpen,
  onToggleSidebar,
}: {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggleSidebar}
      aria-expanded={sidebarOpen}
      aria-label={sidebarOpen ? 'Hide map sidebar' : 'Show map sidebar'}
      className="btn ui-press map-ctrl flex h-full w-8 shrink-0 items-center justify-center border-y border-r border-hairline bg-surface text-ink"
    >
      <span aria-hidden>{sidebarOpen ? '‹' : '›'}</span>
    </button>
  );
}