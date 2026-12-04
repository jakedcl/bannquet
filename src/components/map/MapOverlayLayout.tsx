'use client';

import { useEffect, useState, type CSSProperties, ReactNode } from 'react';
import { MAP_OVERLAY_AUTO_HIDE_MS, MAP_OVERLAY_FADE_MS, stackVisible } from '@/lib/maps/overlay-layout';
import type { SnapName } from '@/lib/sheet-snap';

/**
 * The one layout every map screen draws its overlays into (community, weather, fishing, backcountry).
 * Positioning and z-index live in `src/app/styles/map-overlay.css`; this component only decides which slot
 * content goes in. Rules (also in AGENTS.md, Map system):
 *
 * - `notices`  top-left status text. Never a panel; never positioned by the caller.
 * - `controls` top-right column: zoom, Layers button, 3D.
 * - `layersPanel` the open Layers panel. Phones: first item of the bottom stack. Desktop: drops down under the control buttons.
 * - `legend`   the Legend chip/card, in the bottom stack.
 * - `dock`     transient bottom content (route replay, pile strip), bottom of the stack.
 * - `sheet`    the phone search sheet; `sheetHeight` (its resting height) lifts the stack so nothing sits under it.
 * - `preview`  bottom-left reserved slot (`--map-z-preview`). Location pages use `.page-map-preview` instead.
 *
 * Content goes in a slot; it does not use absolute/fixed/z-index. Need a new kind of overlay? Add a slot here.
 */
export function MapOverlayLayout({
  map,
  notices,
  controls,
  layersPanel,
  legend,
  dock,
  sheet,
  sheetHeight = 0,
  sheetSnap = 'peek',
  phone,
}: {
  map: ReactNode;
  notices?: ReactNode;
  controls?: ReactNode;
  layersPanel?: ReactNode;
  legend?: ReactNode;
  dock?: ReactNode;
  sheet?: ReactNode;
  sheetHeight?: number;
  sheetSnap?: SnapName;
  phone: boolean;
}) {
  const showStack = stackVisible(sheetSnap, phone);
  const style = { '--map-sheet-h': phone ? `${Math.max(0, sheetHeight)}px` : '0px' } as CSSProperties;
  return (
    <div className="map-overlay" style={style} data-phone={phone ? 'true' : 'false'}>
      <div className="map-overlay__canvas">{map}</div>

      {notices ? (
        <div className="map-overlay__notices" data-slot="notices">
          {notices}
        </div>
      ) : null}

      {controls || (!phone && layersPanel) ? (
        <div className="map-overlay__controls" data-slot="controls">
          {controls}
          {!phone && layersPanel ? <div className="map-overlay__popover">{layersPanel}</div> : null}
        </div>
      ) : null}

      <div className="map-overlay__stack" data-slot="stack" hidden={!showStack}>
        {phone ? layersPanel : null}
        {legend}
        {dock ? <div data-slot-fixed className="w-full md:w-auto">{dock}</div> : null}
      </div>

      {phone && sheet ? (
        <div className="map-overlay__sheet" data-slot="sheet">
          {sheet}
        </div>
      ) : null}
    </div>
  );
}

function noticeHideKey(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(noticeHideKey).join('');
  return '';
}

type MapNoticeProps = {
  children: ReactNode;
  tone?: 'default' | 'dark';
  className?: string;
  /** Fade out after ~1s. Restarts when the message text changes. Real errors should leave this off. */
  autoHide?: boolean;
};

/** A status message for the `notices` slot (`tone="dark"` for a short-lived hint). */
export function MapNotice({ autoHide = false, ...props }: MapNoticeProps) {
  const hideKey = autoHide ? noticeHideKey(props.children) : 'static';
  return <MapNoticeBody key={hideKey} autoHide={autoHide} {...props} />;
}

function MapNoticeBody({
  children,
  tone = 'default',
  className = '',
  autoHide = false,
}: MapNoticeProps) {
  const [fading, setFading] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!autoHide) return;
    const fade = window.setTimeout(() => setFading(true), MAP_OVERLAY_AUTO_HIDE_MS);
    const hide = window.setTimeout(() => setHidden(true), MAP_OVERLAY_AUTO_HIDE_MS + MAP_OVERLAY_FADE_MS);
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(hide);
    };
  }, [autoHide]);

  if (autoHide && hidden) return null;

  return (
    <div
      role="status"
      className={`map-overlay__notice${fading ? ' map-overlay__notice--fade' : ''} ${
        tone === 'dark'
          ? 'rounded-panel bg-ink/85 px-3 py-2 text-on-dark shadow-panel'
          : 'ui-panel map-panel bg-surface/90 px-2.5 py-1 text-ink-2'
      } text-caption leading-snug ${className}`}
    >
      {children}
    </div>
  );
}
