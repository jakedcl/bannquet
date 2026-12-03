'use client';

import dynamic from 'next/dynamic';
import type { Selection } from '@/lib/map-explore';
import type { BasemapId } from '@/lib/map';
import type { MapExplorerProfile } from '@/lib/maps/map-types';

const MapExplorerLoader = dynamic(
  () => import('./MapExplorerLoader').then((mod) => mod.MapExplorerLoader),
  { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-surface-gray" /> },
);

export function MapPageClient({
  initialSelection,
  initialBasemap = null,
  mapProfile = 'community',
}: {
  initialSelection: Selection | null;
  initialBasemap?: BasemapId | null;
  mapProfile?: MapExplorerProfile;
}) {
  return (
    <MapExplorerLoader
      initialSelection={initialSelection}
      initialBasemap={initialBasemap}
      mapProfile={mapProfile}
    />
  );
}