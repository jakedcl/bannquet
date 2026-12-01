'use client';

import dynamic from 'next/dynamic';

const MountainWeatherPlacesMap = dynamic(
  () => import('@/components/mountain-weather/MountainWeatherPlacesMap').then((mod) => mod.MountainWeatherPlacesMap),
  { ssr: false, loading: () => <div className="h-64 w-full animate-pulse bg-surface-gray" /> },
);

export { MountainWeatherPlacesMap };