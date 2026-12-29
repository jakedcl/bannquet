import { ADK_AVY_OBSERVATIONS_URL } from '@/lib/mountain-weather/adirondack-place';

/**
 * Community observations for Adirondack peaks. NY DEC issues the official forecast there, so this only says there is
 * none when its bulletin was read and is not current. A failed read has its own message.
 */
export function AdirondackAvalancheCommunityNote({ noCurrentForecast }: { noCurrentForecast: boolean }) {
  return (
    <p className="text-ink-2">
      {noCurrentForecast ? 'No current official avalanche forecast here. That does not mean low danger. ' : null}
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