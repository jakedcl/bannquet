import Link from 'next/link';
import { alertsTabHref, conditionsTabHref } from '@/lib/conditions/hub-paths';
import { alertsStripMiddleCopy } from '@/lib/conditions/alerts-strip-summary';
import {
  avalancheStripMiddleCopy,
  stripAvalancheRows,
} from '@/lib/conditions/alerts-strip-avalanche';
import { readAvalancheHub } from '@/lib/mountain-weather/read-place-avalanche';
import { readNwsAlertsActiveNeSummaries } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';

/** Quiet when clear; one compact row when NWS or high-priority avalanche bulletins are active. */
export async function ConditionsAlertsStrip() {
  const [nwsResult, avalancheHub] = await Promise.all([
    readNwsAlertsActiveNeSummaries(),
    readAvalancheHub(),
  ]);

  const alerts =
    nwsResult.status === 'ok' && nwsResult.data ? nwsResult.data.alerts : [];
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

  const mobile = join(nwsCopy.mobile, avyCopy);
  const desktopMd = join(nwsCopy.desktopMd, avyCopy);
  const desktopLg = join(nwsCopy.desktopLg, avyCopy);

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

  return (
    <Link
      href={stripHref}
      aria-live="polite"
      className={`flex w-full min-h-10 items-center gap-2 rounded-panel border border-hairline px-3 py-2 text-sm no-underline sm:gap-3 ${
        severe ? 'bg-danger/5' : 'bg-warn-soft/40'
      }`}
    >
      <span className="flex shrink-0 items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wide text-danger">
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${severe ? 'bg-danger' : 'bg-warn'}`}
          aria-hidden
        />
        {countLabel}
      </span>
      <span className="min-w-0 flex-1 truncate text-xs normal-case text-ink sm:hidden" title={mobile}>
        {mobile}
      </span>
      <span className="hidden min-w-0 flex-1 truncate text-xs normal-case text-ink sm:block lg:hidden" title={desktopMd}>
        {desktopMd}
      </span>
      <span className="hidden min-w-0 flex-1 truncate text-xs normal-case text-ink lg:block" title={desktopLg}>
        {desktopLg}
      </span>
      <span className="shrink-0 text-xs font-bold text-ink underline decoration-danger/40 underline-offset-2">
        View alerts →
      </span>
    </Link>
  );
}