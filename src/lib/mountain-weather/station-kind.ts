export type StationCardKind = 'station' | 'observer' | 'snow';

/** Matches the green dot: a reading under an hour old. */
const LIVE_UNDER_MINUTES = 60;

/** The line at the top of a card. Only a weather station that reported within the hour is called live. */
export function stationKindLabel(kind: StationCardKind, canBeLive: boolean, ageMinutes: number | null): { text: string; live: boolean } {
  if (kind === 'observer') return { text: 'Observer report', live: false };
  if (kind === 'snow') return { text: 'Snow report', live: false };
  const live = canBeLive && ageMinutes !== null && ageMinutes < LIVE_UNDER_MINUTES;
  return { text: live ? 'Live weather station' : 'Weather station', live };
}
