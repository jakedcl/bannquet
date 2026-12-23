import { ADK_AVY_OBSERVATIONS_URL } from '@/lib/mountain-weather/adirondack-place';

/** Honest context for Adirondack peaks: no official danger forecast; link community observations. */
export function AdirondackAvalancheCommunityNote() {
  return (
    <p className="px-2.5 py-1.5 text-caption leading-snug text-ink-2 sm:px-3">
      No official avalanche danger forecast for the Adirondacks.{' '}
      <a
        href={ADK_AVY_OBSERVATIONS_URL}
        className="font-bold text-ink underline"
        target="_blank"
        rel="noopener noreferrer"
      >
        ADK Avy Observations
      </a>{' '}
      — volunteer field reports, not a danger rating.
    </p>
  );
}