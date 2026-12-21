import {
  avalancheStripMiddleCopy,
  stripAvalancheRows,
} from '@/lib/conditions/alerts-strip-avalanche';
import { alertsStripMiddleCopy } from '@/lib/conditions/alerts-strip-summary';
import { alertsTabHref, conditionsTabHref } from '@/lib/conditions/hub-paths';
import { readAvalancheHub } from '@/lib/mountain-weather/read-place-avalanche';
import { readNwsAlertsActiveNeSummaries } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';

export type ConditionsAlertsStripModel = {
  countLabel: string;
  mobile: string;
  desktopMd: string;
  desktopLg: string;
  href: string;
  severe: boolean;
};

/** Regional NWS + high-priority avalanche copy for the hub strip and menu banner. */
export async function readConditionsAlertsStripModel(): Promise<ConditionsAlertsStripModel | null> {
  const [nwsResult, avalancheHub] = await Promise.all([
    readNwsAlertsActiveNeSummaries(),
    readAvalancheHub(),
  ]);

  const alerts = nwsResult.status === 'ok' && nwsResult.data ? nwsResult.data.alerts : [];
  const avalancheRows = stripAvalancheRows([avalancheHub.mwac, avalancheHub.nysac]);

  if (alerts.length === 0 && avalancheRows.length === 0) return null;

  const nwsSevere = alerts.some(
    (a) => /warning/i.test(a.event) || a.severity === 'Severe' || a.severity === 'Extreme',
  );
  const avalancheSevere = avalancheRows.length > 0;
  const severe = nwsSevere || avalancheSevere;

  const nwsCopy = alertsStripMiddleCopy(alerts);
  const avyCopy = avalancheStripMiddleCopy(avalancheRows);
  const join = (a: string, b: string) => (a && b ? `${a} · ${b}` : a || b);

  const stripHref =
    avalancheRows.length > 0 && alerts.length === 0
      ? alertsTabHref('avalanche')
      : conditionsTabHref('alerts');

  const countLabel =
    alerts.length > 0
      ? `${alerts.length} active alert${alerts.length === 1 ? '' : 's'}`
      : avalancheRows.length === 1
        ? 'Avalanche bulletin'
        : `${avalancheRows.length} avalanche bulletins`;

  return {
    countLabel,
    mobile: join(nwsCopy.mobile, avyCopy),
    desktopMd: join(nwsCopy.desktopMd, avyCopy),
    desktopLg: join(nwsCopy.desktopLg, avyCopy),
    href: stripHref,
    severe,
  };
}