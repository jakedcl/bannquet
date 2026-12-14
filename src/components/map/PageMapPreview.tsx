import Link from 'next/link';
import { ESRI_USA_TOPO_ATTRIBUTION } from '@/lib/maps/map';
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
  community: 'Community',
  weather: 'Weather',
  fishing: 'Fishing',
  backcountry: 'Backcountry',
};

/**
 * Static floating map on location pages. Phones see a chip; desktop sees a stitched topo card.
 * Positioning lives in `src/app/styles/map-overlay.css` (`.page-map-preview`). Tap opens the full map.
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
}) {
  if (!isPreviewLatLng(lat, lng)) return null;
  const resolvedZoom = zoom ?? defaultPreviewZoom(mapId);
  const link = href ?? pagePreviewHref({ mapId, lat, lng, zoom: resolvedZoom, selection });
  if (!link) return null;

  const view = tilesForPreview(lng, lat, resolvedZoom);
  const focus = projectToPreview(lng, lat, view);
  const nearby = pins.filter((pin) => !isSamePreviewPoint(pin, { lat, lng }));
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
                return <path key={line.id} d={d} className="page-map-preview__line" />;
              })}
              {nearby.map((pin) => {
                const point = projectToPreview(pin.lng, pin.lat, view);
                if (!point.visible) return null;
                return <circle key={pin.id} cx={point.x} cy={point.y} r={3.5} className="page-map-preview__dot" />;
              })}
              {focus.visible ? (
                <circle cx={focus.x} cy={focus.y} r={5.5} className="page-map-preview__dot page-map-preview__dot--focus" />
              ) : null}
            </svg>
          </span>
          <span className="page-map-preview__credit" title={ESRI_USA_TOPO_ATTRIBUTION}>
            Topo: Esri, USGS
          </span>
        </span>
      </Link>
      <div className="page-map-preview-spacer" aria-hidden="true" />
    </>
  );
}
