import Link from 'next/link';
import { MapIcon } from '@/components/hub/Icons';
import { mapSpotHref, type SpotMap } from '@/lib/maps/map-spot';

/**
 * A small map icon that opens a thing's spot on the map it belongs to. Renders nothing when the thing has no location,
 * so a row never shows a dead icon.
 */
export function MapSpotLink({
  map,
  lat,
  lng,
  label,
  zoom,
  className = '',
}: {
  map: SpotMap;
  lat: number | null | undefined;
  lng: number | null | undefined;
  label: string;
  zoom?: number;
  className?: string;
}) {
  const href = mapSpotHref(map, lat, lng, zoom);
  if (!href) return null;
  return (
    <Link href={href} title={`Show ${label} on the map`} aria-label={`Show ${label} on the map`} className={`map-spot-link inline-flex shrink-0 align-middle text-ink-2 hover:text-ink ${className}`}>
      <MapIcon className="h-4 w-4" />
    </Link>
  );
}
