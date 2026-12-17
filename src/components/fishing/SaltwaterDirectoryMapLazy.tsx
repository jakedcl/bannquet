'use client';

import dynamic from 'next/dynamic';

export const SaltwaterDirectoryMap = dynamic(
  () => import('@/components/fishing/SaltwaterDirectoryMap').then((mod) => mod.SaltwaterDirectoryMap),
  { ssr: false },
);