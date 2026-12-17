import { formatClock12 } from '@/lib/mountain-weather/format-display';
import type { PlaceSkyData } from '@/lib/mountain-weather/sky-types';

export function PlaceSunBar({
  sky,
  moreHref,
}: {
  sky: PlaceSkyData;
  moreHref?: string | null;
}) {
  const today = sky.days[0];
  const sunrise = formatClock12(today?.sunEvents.find((event) => event.phen === 'Rise')?.display);
  const sunset = formatClock12(today?.sunEvents.find((event) => event.phen === 'Set')?.display);
  if (!sunrise && !sunset) return null;
  return (
    <p className="panel flex items-center gap-4 px-3.5 py-2.5 text-meta">
      <span>
        Sunrise <b>{sunrise ?? '—'}</b>
      </span>
      <span>
        Sunset <b>{sunset ?? '—'}</b>
      </span>
      {moreHref ? (
        <a href={moreHref} className="ml-auto font-bold underline">
          More ›
        </a>
      ) : null}
    </p>
  );
}