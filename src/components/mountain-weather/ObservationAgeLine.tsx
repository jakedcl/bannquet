import { observationAgeLine, observationAgeSentence, type ObservationAgeInput } from '@/lib/mountain-weather/observation-age';

export function ObservationAgeText({ reading, className }: { reading: ObservationAgeInput; className?: string }) {
  const line = observationAgeLine(reading);
  const text = observationAgeSentence(line);
  const staleClass = line.stale ? 'opacity-60' : '';
  return (
    <span className={[className, staleClass].filter(Boolean).join(' ') || undefined}>
      {line.stale ? <span className="font-bold">Stale report · </span> : null}
      {text}
    </span>
  );
}