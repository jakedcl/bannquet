'use client';

import dynamic from 'next/dynamic';
import type { Selection } from '@/lib/map-explore';

const MapExplorerLoader = dynamic(
  () => import('./MapExplorerLoader').then((mod) => mod.MapExplorerLoader),
  { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-surface-gray" /> },
);

export function MapPageClient({ initialSelection }: { initialSelection: Selection | null }) {
  return <MapExplorerLoader initialSelection={initialSelection} />;
}