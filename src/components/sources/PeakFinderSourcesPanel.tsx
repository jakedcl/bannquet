import Link from 'next/link';
import { Card } from '@/components/hub/Card';
import { PEAK_CREDITS } from '@/lib/peak-finder/constants';

/** Where Peak Finder's peaks, magnetic declination and terrain come from. */
export function PeakFinderSourcesPanel() {
  return (
    <>
      <Card title="Peaks and terrain">
        <p className="text-sm">{PEAK_CREDITS}</p>
        <p className="mt-2 text-sm text-ink-2">
          Peaks are built ahead of time from OpenStreetMap and GeoNames and saved as static files. Terrain is fetched in
          your browser, and nothing about your location is sent to Bannquet.
        </p>
      </Card>
      <Card title="Magnetic declination">
        <p className="text-sm">
          Declination comes from the NOAA World Magnetic Model (WMM2025), saved as a table for the 50 states and DC.
        </p>
      </Card>
      <p className="text-sm">
        <Link href="/peak-finder" className="font-bold underline">Open Peak Finder</Link>
      </p>
    </>
  );
}
