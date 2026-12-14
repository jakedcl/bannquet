'use client';

import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';

const MapHostProvider = dynamic(() => import('./MapHostProvider').then((mod) => mod.MapHostProvider), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-surface-gray" />,
});

/** Loads the host (and MapLibre with it) in the browser only, then renders the map screens inside it. */
export function MapHostShell({ children }: { children: ReactNode }) {
  return <MapHostProvider>{children}</MapHostProvider>;
}
