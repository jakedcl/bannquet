import { mtnForecastListNoteForPlace } from '@/lib/mountain-weather/mtn-point-catalog';

export function MtnForecastListNote({
  placeId,
  className = 'text-meta text-ink-2',
}: {
  placeId: string;
  className?: string;
}) {
  const note = mtnForecastListNoteForPlace(placeId);
  if (!note) return null;
  return <span className={className}>{note}</span>;
}