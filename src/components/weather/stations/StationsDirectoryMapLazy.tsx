'use client';

import dynamic from 'next/dynamic';

export const StationsDirectoryMap = dynamic(
  () => import('@/components/weather/stations/StationsDirectoryMap').then((mod) => mod.StationsDirectoryMap),
  { ssr: false },
);