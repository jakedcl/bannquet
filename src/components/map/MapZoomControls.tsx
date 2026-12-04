'use client';

import { useEffect, useState } from 'react';
import type { Map as MlMap } from 'maplibre-gl';

/**
 * Zoom in / out (and a reset-north button while the map is rotated or tilted), sized from the overlay layout
 * token so it lines up with the Layers and 3D buttons in the same column. Replaces MapLibre's own control, which
 * sat outside the layout and forced the other buttons to be placed by hand.
 */
export function MapZoomControls({ map }: { map: MlMap | null }) {
  const [skewed, setSkewed] = useState(false);

  useEffect(() => {
    if (!map) return;
    const sync = () => setSkewed(Math.abs(map.getBearing()) > 0.5 || map.getPitch() > 0.5);
    sync();
    map.on('rotate', sync);
    map.on('pitch', sync);
    return () => {
      map.off('rotate', sync);
      map.off('pitch', sync);
    };
  }, [map]);

  return (
    <div role="group" aria-label="Zoom" className="map-ctrl-group">
      <button type="button" aria-label="Zoom in" disabled={!map} onClick={() => map?.zoomIn()}>
        +
      </button>
      <button type="button" aria-label="Zoom out" disabled={!map} onClick={() => map?.zoomOut()}>
        <span aria-hidden>−</span>
      </button>
      {skewed ? (
        <button type="button" aria-label="Reset north and tilt" onClick={() => map?.resetNorthPitch()}>
          <span aria-hidden className="text-sm">N</span>
        </button>
      ) : null}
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
