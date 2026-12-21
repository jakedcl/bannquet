import { formatClock12 } from '@/lib/mountain-weather/format-display';
import type { PlaceSkyData } from '@/lib/mountain-weather/sky-types';

function sunTimesFromSky(sky: PlaceSkyData | null | undefined) {
  const today = sky?.days[0];
  const sunrise = formatClock12(today?.sunEvents.find((event) => event.phen === 'Rise')?.display);
  const sunset = formatClock12(today?.sunEvents.find((event) => event.phen === 'Set')?.display);
  return { sunrise, sunset };
}

/** Inline sunrise/sunset next to forecast condition text (no panel). */
export function PlaceSunTimes({
  sky,
  moreHref,
  className = '',
}: {
  sky?: PlaceSkyData | null;
  moreHref?: string | null;
  className?: string;
}) {
  const { sunrise, sunset } = sunTimesFromSky(sky);
  if (!sunrise && !sunset && !moreHref) return null;
  return (
    <span
      className={`inline-flex max-w-full flex-wrap items-center gap-x-3 gap-y-0.5 text-caption text-ink-2 ${className}`}
    >
      {sunrise ? (
        <span>
          Sunrise <b className="font-bold text-ink">{sunrise}</b>
        </span>
      ) : null}
      {sunset ? (
        <span>
          Sunset <b className="font-bold text-ink">{sunset}</b>
        </span>
      ) : null}
      {moreHref ? (
        <a href={moreHref} className="font-bold text-ink underline decoration-brand/40 underline-offset-2">
          More ›
        </a>
      ) : null}
    </span>
  );
}

export function PlaceSunBar({
  sky,
  moreHref,
}: {
  sky: PlaceSkyData;
  moreHref?: string | null;
}) {
  const { sunrise, sunset } = sunTimesFromSky(sky);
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