import Link from 'next/link';
import { ESRI_USA_TOPO_ATTRIBUTION } from '@/lib/maps/map';
import {
  PREVIEW_LINE_WIDTH,
  PREVIEW_PIN_HALO,
  PREVIEW_PIN_RADIUS,
  PREVIEW_PIN_RADIUS_FOCUS,
  PREVIEW_PIN_STROKE,
  PREVIEW_ROUTE_CASING,
} from '@/lib/maps/map-scene/preview-style';
import {
  defaultPreviewZoom,
  isPreviewLatLng,
  isSamePreviewPoint,
  pagePreviewHref,
  projectToPreview,
  tilesForPreview,
  type PagePreviewLine,
  type PagePreviewMapId,
  type PagePreviewPin,
  type PagePreviewSelection,
} from '@/lib/maps/page-preview';

const MAP_LABEL: Record<PagePreviewMapId, string> = {
  community: 'Map',
  weather: 'Weather',
  fishing: 'Fishing',
  backcountry: 'Backcountry',
};

/**
 * Static floating map on location pages. Phones see a chip; desktop sees a stitched topo card.
 * Positioning lives in `src/app/styles/map-overlay.css` (`.page-map-preview`). Tap opens `/map`.
 */
export function PageMapPreview({
  mapId,
  lat,
  lng,
  zoom,
  label,
  href,
  selection,
  pins = [],
  lines = [],
  focusColor,
  layoutReserve = true,
}: {
  mapId: PagePreviewMapId;
  lat: number;
  lng: number;
  zoom?: number;
  label: string;
  href?: string;
  selection?: PagePreviewSelection;
  pins?: readonly PagePreviewPin[];
  lines?: readonly PagePreviewLine[];
  /** Override focus dot color (defaults to the focus item's pin color when found). */
  focusColor?: string;
  /** When false, skip the in-flow spacer (fixed preview only; use on stacked hub pages). */
  layoutReserve?: boolean;
}) {
  if (!isPreviewLatLng(lat, lng)) return null;
  const resolvedZoom = zoom ?? defaultPreviewZoom(mapId);
  const link = href ?? pagePreviewHref({ mapId, lat, lng, zoom: resolvedZoom, selection });
  if (!link) return null;

  const view = tilesForPreview(lng, lat, resolvedZoom);
  const focus = projectToPreview(lng, lat, view);
  const nearby = pins.filter((pin) => !isSamePreviewPoint(pin, { lat, lng }));
  const matchedFocus = pins.find((pin) => isSamePreviewPoint(pin, { lat, lng }));
  const resolvedFocusColor = focusColor ?? matchedFocus?.color;
  const mapName = MAP_LABEL[mapId];
  const aria = `Open ${label} on the ${mapName} map`;

  return (
    <>
      <Link href={link} className="page-map-preview" aria-label={aria}>
        <span className="page-map-preview__chip">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
            <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z" />
            <path d="M9 4v14M15 6v14" />
          </svg>
        </span>
        <span className="page-map-preview__card">
          <span className="page-map-preview__stage" aria-hidden="true">
            {view.tiles.map((tile) => {
              /* XYZ topo tiles; next/image is not used for a stitched mosaic. */
              return (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={`${tile.z}-${tile.x}-${tile.y}`}
                  src={tile.url}
                  alt=""
                  width={256}
                  height={256}
                  className="page-map-preview__tile"
                  style={{ left: tile.left, top: tile.top }}
                  decoding="async"
                  draggable={false}
                />
              );
            })}
            <svg
              className="page-map-preview__marks"
              viewBox={`0 0 ${view.width} ${view.height}`}
              width={view.width}
              height={view.height}
            >
              {lines.map((line) => {
                const d = line.coordinates
                  .map(([lineLng, lineLat], index) => {
                    const point = projectToPreview(lineLng, lineLat, view);
                    return `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <path
                    key={`casing-${line.id}`}
                    d={d}
                    fill="none"
                    stroke={PREVIEW_ROUTE_CASING}
                    strokeWidth={PREVIEW_LINE_WIDTH + 1.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.85}
                  />
                );
              })}
              {lines.map((line) => {
                const d = line.coordinates
                  .map(([lineLng, lineLat], index) => {
                    const point = projectToPreview(lineLng, lineLat, view);
                    return `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <path
                    key={line.id}
                    d={d}
                    fill="none"
                    stroke={line.color}
                    strokeWidth={PREVIEW_LINE_WIDTH}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                );
              })}
              {nearby.map((pin) => {
                const point = projectToPreview(pin.lng, pin.lat, view);
                if (!point.visible) return null;
                return (
                  <circle
                    key={pin.id}
                    cx={point.x}
                    cy={point.y}
                    r={PREVIEW_PIN_RADIUS}
                    fill={pin.color}
                    stroke={PREVIEW_PIN_HALO}
                    strokeWidth={PREVIEW_PIN_STROKE}
                  />
                );
              })}
              {focus.visible ? (
                <circle
                  cx={focus.x}
                  cy={focus.y}
                  r={PREVIEW_PIN_RADIUS_FOCUS}
                  className={resolvedFocusColor ? undefined : 'page-map-preview__dot page-map-preview__dot--focus'}
                  fill={resolvedFocusColor ?? undefined}
                  stroke={PREVIEW_PIN_HALO}
                  strokeWidth={PREVIEW_PIN_STROKE + 0.25}
                />
              ) : null}
            </svg>
          </span>
          <span className="page-map-preview__credit" title={ESRI_USA_TOPO_ATTRIBUTION}>
            {lat.toFixed(4)}, {lng.toFixed(4)} · Topo: Esri, USGS
          </span>
        </span>
      </Link>
      {layoutReserve ? <div className="page-map-preview-spacer" aria-hidden="true" /> : null}
    </>
  );
}