import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import {
  defaultLegendOpen,
  enforceSheet,
  loadMapLegendOpen,
  MAP_POPUP_COVERED_EVENT,
  panelsAllowed,
  saveMapLegendOpen,
  setPanelOpen,
  type OpenPanels,
  type PrimaryPanel,
} from '@/lib/maps/overlay-layout';
import type { SnapName } from '@/lib/sheet-snap';
import { useMapLayersMenu } from './useMapLayersMenu';

const noSubscribe = () => () => {};

/**
 * Open state for the Layers and Legend panels of one map, following the overlay rules (see overlay-layout.ts):
 * one primary panel at a time on phones, panels close when the search sheet is raised, and a panel opened over
 * a raised sheet lowers it. The legend's open/closed choice is remembered per map
 * (`bannquet:map-legend-open:<mapId>`); without one it is open on desktop and a closed chip on phones.
 */
export function useMapOverlayPanels({
  mapId,
  phone,
  sheetSnap,
  onRequestPeek,
  legendDefaultOpen,
}: {
  mapId: string;
  phone: boolean;
  sheetSnap: SnapName;
  /** Lower the search sheet to its resting height. */
  onRequestPeek?: () => void;
  /** When nothing is saved yet; defaults to open on desktop, closed chip on phones. */
  legendDefaultOpen?: boolean;
}) {
  // What this browser saved for the legend (null on the server and when nothing is saved).
  const saved = useSyncExternalStore(noSubscribe, () => loadMapLegendOpen(mapId), () => null);
  // What the person has done this visit; legend stays null until they touch it.
  const [choice, setChoice] = useState<{ layers: boolean; legend: boolean | null }>({ layers: false, legend: null });

  const legendFallback = legendDefaultOpen ?? defaultLegendOpen(phone);
  let resolved: OpenPanels = { layers: choice.layers, legend: choice.legend ?? saved ?? legendFallback };
  if (phone && resolved.layers && resolved.legend) resolved = { layers: true, legend: false };

  // Raising the sheet closes the panels for good (they do not pop back when it is lowered).
  if (!panelsAllowed(sheetSnap, phone) && (choice.layers || resolved.legend)) {
    setChoice({ layers: false, legend: false });
  }
  const shown = enforceSheet(resolved, sheetSnap, phone);

  const setOpen = useCallback(
    (panel: PrimaryPanel, open: boolean) => {
      if (open && phone && sheetSnap !== 'peek') onRequestPeek?.();
      const next = setPanelOpen(shown, panel, open, phone);
      setChoice({ layers: next.layers, legend: next.legend });
      if (panel === 'legend') saveMapLegendOpen(mapId, open);
    },
    [mapId, onRequestPeek, phone, shown, sheetSnap],
  );

  const setLayersOpen = useCallback((open: boolean) => setOpen('layers', open), [setOpen]);
  const setLegendOpen = useCallback((open: boolean) => setOpen('legend', open), [setOpen]);

  // A popup that opens under a panel folds the panels away for this visit (the saved legend choice is untouched).
  useEffect(() => {
    const fold = () => setChoice({ layers: false, legend: false });
    window.addEventListener(MAP_POPUP_COVERED_EVENT, fold);
    return () => window.removeEventListener(MAP_POPUP_COVERED_EVENT, fold);
  }, []);

  useMapLayersMenu(shown.layers, setLayersOpen);

  return { layersOpen: shown.layers, legendOpen: shown.legend, setLayersOpen, setLegendOpen };
}
