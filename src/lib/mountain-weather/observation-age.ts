import type { StationSource } from '@/lib/mountain-weather/stations';
import { staleAfterMinutes } from '@/lib/mountain-weather/freshness-cutoffs';
import { formatObservationAge } from '@/lib/mountain-weather/format-display';

export type ObservationAgeInput = {
  ageMinutes: number | null;
  stale: boolean;
  undated?: boolean;
  source?: StationSource;
  manual?: boolean;
};

export type ObservationAgeLine = {
  /** Short prefix: Live when the report is current; Recorded for table or daily reports. */
  prefix: 'Live' | 'Recorded' | null;
  /** Relative phrase, e.g. "12 min ago" or "observation time unknown". */
  phrase: string;
  stale: boolean;
  undated: boolean;
};

/** One age label for Live cards, Snow on-the-ground rows, and station pages. */
export function observationAgeLine(input: ObservationAgeInput): ObservationAgeLine {
  const undated = input.undated === true || input.ageMinutes === null;
  if (undated) {
    return { prefix: null, phrase: 'observation time unknown', stale: false, undated: true };
  }
  const phrase = formatObservationAge(input.ageMinutes);
  const manual =
    input.manual === true || input.source === 'OBSERVER' || input.source === 'COCORAHS';
  const liveSources: StationSource[] = ['NWS', 'MWO', 'NYSM', 'ASRC', 'WEATHERLINK', 'AMBIENT', 'RESORT', 'COMPASS', 'NRCS'];
  const canBeLive = !manual && (input.source == null || liveSources.includes(input.source));
  // "Live" means inside the source's own stale cutoff (freshness-cutoffs.ts); a source with no time is never live.
  const limit = staleAfterMinutes(input.source);
  const freshEnough = input.ageMinutes !== null && limit !== null && input.ageMinutes <= limit;
  const live = canBeLive && freshEnough && !input.stale;
  return {
    prefix: live ? 'Live' : manual || !canBeLive ? 'Recorded' : 'Recorded',
    phrase,
    stale: input.stale,
    undated: false,
  };
}

/** Sentence for UI: "Live · 12 min ago" or "Recorded · 6 hours ago". */
export function observationAgeSentence(line: ObservationAgeLine): string {
  if (line.undated) return line.phrase;
  const bits = [line.prefix, line.phrase].filter(Boolean);
  return bits.join(' · ');
}