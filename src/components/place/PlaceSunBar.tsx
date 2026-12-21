import { formatClock12 } from '@/lib/mountain-weather/format-display';
import type { PlaceSkyData, UsnoTimedEvent } from '@/lib/mountain-weather/sky-types';

function eventClock(events: UsnoTimedEvent[] | undefined, phen: string): string | null {
  const hit = events?.find((event) => event.phen === phen);
  return hit ? formatClock12(hit.display) : null;
}

function sunTimesFromSky(sky: PlaceSkyData | null | undefined) {
  const today = sky?.days[0];
  const sunrise = eventClock(today?.sunEvents, 'Rise');
  const sunset = eventClock(today?.sunEvents, 'Set');
  return { sunrise, sunset };
}

type SunMoonChip = { label: string; value: string };

function sunMoonChips(sky: PlaceSkyData | null | undefined): SunMoonChip[] {
  const today = sky?.days[0];
  if (!today) return [];
  const chips: SunMoonChip[] = [];
  const push = (label: string, value: string | null) => {
    if (value) chips.push({ label, value });
  };
  push('Sunrise', eventClock(today.sunEvents, 'Rise'));
  push('Sunset', eventClock(today.sunEvents, 'Set'));
  push('First light', eventClock(today.sunEvents, 'Begin Civil Twilight'));
  push('Last light', eventClock(today.sunEvents, 'End Civil Twilight'));
  push('Moonrise', eventClock(today.moonEvents, 'Rise'));
  push('Moonset', eventClock(today.moonEvents, 'Set'));
  if (today.curphase) {
    const phase = today.fracillum ? `${today.curphase} (${today.fracillum})` : today.curphase;
    chips.push({ label: 'Moon', value: phase });
  } else if (today.fracillum) {
    chips.push({ label: 'Illumination', value: today.fracillum });
  }
  return chips;
}

/** Inline USNO sun and moon times on the forecast header (compact, omits missing fields). */
export function PlaceSunTimes({
  sky,
  className = '',
}: {
  sky?: PlaceSkyData | null;
  className?: string;
}) {
  const chips = sunMoonChips(sky);
  if (!chips.length) return null;
  return (
    <span
      className={`inline-flex max-w-full flex-wrap items-center gap-x-3 gap-y-0.5 text-caption text-ink-2 ${className}`}
    >
      {chips.map((chip) => (
        <span key={chip.label}>
          {chip.label} <b className="font-bold text-ink">{chip.value}</b>
        </span>
      ))}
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