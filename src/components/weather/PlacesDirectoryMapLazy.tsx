'use client';

import dynamic from 'next/dynamic';

const PlacesDirectoryMap = dynamic(
  () => import('@/components/weather/PlacesDirectoryMap').then((mod) => mod.PlacesDirectoryMap),
  { ssr: false, loading: () => <div className="h-[min(60vh,28rem)] w-full animate-pulse bg-surface-gray" /> },
);

export { PlacesDirectoryMap };