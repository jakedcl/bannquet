import type { ReactNode } from 'react';

function BentoTile({ id, children, className = '' }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <div id={id} className={`panel min-w-0 p-3 sm:p-4 ${className}`}>
      {children}
    </div>
  );
}

export function MoreTabBento({
  sunMoon,
  facts,
  nearbyPeaks,
  airQuality,
  landAccess,
}: {
  sunMoon: ReactNode;
  facts: ReactNode;
  nearbyPeaks: ReactNode;
  airQuality: ReactNode;
  landAccess: ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <BentoTile id="sun-moon">{sunMoon}</BentoTile>
        <BentoTile>{facts}</BentoTile>
        {nearbyPeaks ? <BentoTile className="md:col-span-2">{nearbyPeaks}</BentoTile> : null}
        <BentoTile>{airQuality}</BentoTile>
        <BentoTile>{landAccess}</BentoTile>
      </div>
    </div>
  );
}