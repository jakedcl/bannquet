/** A station the loader tried but left out of the live list, with the reason in plain words. */
export type NotReportingEntry = {
  name: string;
  stationId?: string;
  reason: string;
};

/** The loader's own reasons, worded for visitors. */
const KNOWN: Record<string, string> = {
  'no report in the last day': 'no report in the last 24 hours',
  'no report in the last two hours': 'no report in the last 2 hours',
  'no temperature or wind': 'sends no temperature or wind',
  'no readable time stamp': 'its report has no time',
  'placeholder station': 'the source lists it only as a placeholder',
  'no station data': 'the source sent no data',
  'no data': 'the source sent no data',
  'not in the mesonet feed': 'not in the mesonet feed right now',
  'not in the Compass feed': 'not in the road station feed right now',
  'not on the resort page': 'not on the resort page right now',
  'NOHRSC table unavailable': 'the snow depth table did not answer',
  'HYD not fetched': 'its source was not read',
  'no snow depth or weather in the latest report': 'its latest report has no snow depth or weather',
};

/**
 * Turns a loader reason into visitor wording. Source errors (HTTP codes, timeouts, unreadable replies) become
 * "source did not answer" or "source sent something unreadable"; anything not recognised passes through as given.
 */
export function notReportingReasonText(why: string): string {
  const reason = why.trim();
  if (KNOWN[reason]) return KNOWN[reason];
  if (/no latest observation published/i.test(reason)) return 'the source has published no report for it';
  if (/^Source data could not be parsed/i.test(reason)) return 'the source sent something unreadable';
  if (/^Could not load the latest NOHRSC/i.test(reason)) return KNOWN['NOHRSC table unavailable']!;
  if (/^HTTP \d{3}$/.test(reason) || /\b(timed? ?out|abort|fetch failed|ECONN|ENOTFOUND|network)\b/i.test(reason)) {
    return 'source did not answer';
  }
  return reason;
}

/** Groups the list by reason, keeping first-seen order for reasons and for stations within each. */
export function groupNotReporting(entries: readonly NotReportingEntry[]): { reason: string; stations: NotReportingEntry[] }[] {
  const groups = new Map<string, NotReportingEntry[]>();
  for (const entry of entries) {
    const list = groups.get(entry.reason);
    if (list) list.push(entry);
    else groups.set(entry.reason, [entry]);
  }
  return [...groups].map(([reason, stations]) => ({ reason, stations }));
}

/** The reason one station is out of the live list right now, or null when it is in it (or was not tried). */
export function notReportingReasonFor(entries: readonly NotReportingEntry[] | undefined, stationId: string): string | null {
  return entries?.find((entry) => entry.stationId === stationId)?.reason ?? null;
}
