import type { NwsAlertSummary } from '@/lib/mountain-weather/map-types';

function levelRank(event: string): number {
  if (/warning/i.test(event)) return 0;
  if (/watch/i.test(event)) return 1;
  if (/advisory/i.test(event)) return 2;
  return 3;
}

export function alertEventCounts(alerts: Pick<NwsAlertSummary, 'event'>[]): Array<{ event: string; count: number }> {
  const map = new Map<string, number>();
  for (const row of alerts) {
    const event = row.event?.trim() || 'Alert';
    map.set(event, (map.get(event) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([event, count]) => ({ event, count }))
    .sort((a, b) => {
      const byLevel = levelRank(a.event) - levelRank(b.event);
      if (byLevel !== 0) return byLevel;
      return b.count - a.count;
    });
}

const MID = ' · ';

function summaryLine(
  grouped: Array<{ event: string; count: number }>,
  maxTypes: number,
): string {
  const shown = grouped.slice(0, maxTypes);
  const moreTypes = grouped.length - shown.length;
  const parts = shown.map((r) => `${r.event} (${r.count})`);
  if (moreTypes > 0) parts.push(`+${moreTypes} more`);
  return parts.join(MID);
}

type StripAlertLine = Pick<NwsAlertSummary, 'event' | 'areaDesc'>;

/** Responsive middle copy for the hub alerts strip. */
export function alertsStripMiddleCopy(alerts: StripAlertLine[]): {
  mobile: string;
  desktopMd: string;
  desktopLg: string;
} {
  if (alerts.length === 0) return { mobile: '', desktopMd: '', desktopLg: '' };

  if (alerts.length === 1) {
    const a = alerts[0];
    const area = a.areaDesc?.trim();
    const bit = area ? `${a.event} — ${area}` : a.event;
    return { mobile: bit, desktopMd: bit, desktopLg: bit };
  }

  if (alerts.length === 2) {
    const line = alerts.map((a) => a.event).join(MID);
    return { mobile: line, desktopMd: line, desktopLg: line };
  }

  const grouped = alertEventCounts(alerts);
  const mobileTop = grouped[0];
  const mobile = mobileTop ? `${mobileTop.event} (${mobileTop.count})` : '';
  return {
    mobile,
    desktopMd: summaryLine(grouped, 2),
    desktopLg: summaryLine(grouped, 3),
  };
}