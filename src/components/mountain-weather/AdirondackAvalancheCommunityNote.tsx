import { ADK_AVY_OBSERVATIONS_URL } from '@/lib/mountain-weather/adirondack-place';

/** Honest context for Adirondack peaks: no official danger forecast; link community observations. */
export function AdirondackAvalancheCommunityNote() {
  return (
    <p className="px-2.5 py-2.5 text-caption leading-relaxed text-ink-2 sm:px-3">
      No official avalanche danger forecast covers the Adirondacks. For community snowpack and avalanche field observations,
      see{' '}
      <a
        href={ADK_AVY_OBSERVATIONS_URL}
        className="font-bold text-ink underline"
        target="_blank"
        rel="noopener noreferrer"
      >
        ADK Avy Observations
      </a>{' '}
      (Adirondack Community Avalanche Project) — volunteer field reports, not an official forecast or danger rating.
    </p>
  );
}