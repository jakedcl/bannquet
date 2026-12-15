'use client';

import type { Map as MlMap } from 'maplibre-gl';

/**
 * Zoom in / out, sized from the overlay layout token so it lines up with the
 * 3D and Layers buttons in the same column.
 */
export function MapZoomControls({ map }: { map: MlMap | null }) {
  return (
    <div role="group" aria-label="Zoom" className="map-ctrl-group">
      <button type="button" aria-label="Zoom in" disabled={!map} onClick={() => map?.zoomIn()}>
        +
      </button>
      <button type="button" aria-label="Zoom out" disabled={!map} onClick={() => map?.zoomOut()}>
        <span aria-hidden>−</span>
      </button>
    </div>
  );
}

/** The 3D terrain toggle for the `controls` slot. */
export function MapThreeDButton({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? 'Switch to flat map' : 'Switch to 3D terrain'}
      onClick={onToggle}
      className={`btn ui-press map-ctrl flex items-center justify-center font-bold ${on ? 'btn-green' : 'text-ink'}`}
    >
      3D
    </button>
  );
}