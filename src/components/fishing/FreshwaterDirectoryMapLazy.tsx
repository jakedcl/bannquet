'use client';

import dynamic from 'next/dynamic';

export const FreshwaterDirectoryMap = dynamic(
  () => import('@/components/fishing/FreshwaterDirectoryMap').then((mod) => mod.FreshwaterDirectoryMap),
  { ssr: false },
);