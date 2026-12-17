'use client';

import dynamic from 'next/dynamic';

export const MountainsDirectoryMap = dynamic(
  () => import('@/components/mountains/MountainsDirectoryMap').then((mod) => mod.MountainsDirectoryMap),
  { ssr: false },
);