import Link from 'next/link';
import { browseMapHref } from '@/lib/maps/browse-map-link';
import type { PagePreviewMapId } from '@/lib/maps/page-preview';

/** Understated link from a browse table to the map with the matching layers on. */
export function ViewOnMapLink({ mapId, className = '' }: { mapId: PagePreviewMapId; className?: string }) {
  return (
    <Link href={browseMapHref(mapId)} className={`text-meta font-bold underline ${className}`}>
      View on map
    </Link>
  );
}