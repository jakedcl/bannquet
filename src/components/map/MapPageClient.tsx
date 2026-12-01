'use client';

import dynamic from 'next/dynamic';
import type { Selection } from '@/lib/map-explore';
import type { BasemapId } from '@/lib/map';

const MapExplorerLoader = dynamic(
  () => import('./MapExplorerLoader').then((mod) => mod.MapExplorerLoader),
  { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-surface-gray" /> },
);

export function MapPageClient({
  initialSelection,
  initialBasemap = null,
}: {
  initialSelection: Selection | null;
  initialBasemap?: BasemapId | null;
}) {
  return <MapExplorerLoader initialSelection={initialSelection} initialBasemap={initialBasemap} />;
}