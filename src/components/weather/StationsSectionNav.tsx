'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { Switcher } from '@/components/hub/Switcher';

/** Top-level Stations vs Webcams; the kind switcher below stays on the stations view only. */
export function StationsSectionNav({ camerasView = false }: { camerasView?: boolean }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const onWebcams =
    camerasView ||
    pathname.startsWith('/weather/webcams') ||
    (pathname === '/weather/stations' && searchParams.get('kind') === 'cameras');
  const value = onWebcams ? 'webcams' : 'stations';
  return (
    <Switcher
      label="Stations or webcams"
      value={value}
      items={[
        { id: 'stations', label: 'Stations', href: '/weather/stations' },
        { id: 'webcams', label: 'Webcams', href: '/weather/webcams' },
      ]}
      className="mb-4"
    />
  );
}