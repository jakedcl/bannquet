import Link from 'next/link';

/** Radar timing and mosaic loops stay off the Layers panel (handoff step 5). */
export function WeatherMapRadarControls() {
  return (
    <div className="flex flex-col gap-1.5 border-t border-hairline pt-2">
      <p className="text-caption font-bold text-ink">Radar &amp; satellite</p>
      <p className="text-caption leading-snug text-ink-2">
        Northeast mosaic and site loops animate on the radar hub. Imagery legend rows mark products that are not drawn as vectors on this map.
      </p>
      <Link href="/weather/radar" className="btn btn-green w-full !justify-center text-sm">
        Open radar hub
      </Link>
    </div>
  );
}