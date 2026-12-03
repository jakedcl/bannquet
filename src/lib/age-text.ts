/** "5 min", "17 h", "2 d": short enough to always fit beside a label. */
export function agoText(minutes: number): string {
  if (minutes < 60) return `${Math.max(0, Math.round(minutes))} min`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h`;
  return `${Math.floor(minutes / 1440)} d`;
}

/** Minutes from an ISO time to `now`, or null when the time does not parse. */
export function minutesSince(iso: string | null | undefined, now: number): number | null {
  if (!iso) return null;
  const time = Date.parse(iso);
  return Number.isFinite(time) ? (now - time) / 60000 : null;
}
