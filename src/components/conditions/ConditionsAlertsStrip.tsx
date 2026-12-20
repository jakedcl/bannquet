import Link from 'next/link';
import { conditionsTabHref } from '@/lib/conditions/hub-paths';
import { readNwsAlertsActiveNeSummaries } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import { alertLabel } from '@/lib/weather-glance';

/** Quiet when clear; one compact row when NWS has active alerts in the Northeast. */
export async function ConditionsAlertsStrip() {
  const result = await readNwsAlertsActiveNeSummaries();
  if (result.status !== 'ok' || !result.data) return null;
  const alerts = result.data.alerts;
  if (alerts.length === 0) {
    return (
      <p className="text-xs text-ink-2" aria-live="polite">
        No active weather alerts in NY, VT, NH, or ME.
      </p>
    );
  }
  const headline = alertLabel(alerts.map((a) => ({ event: a.event, severity: a.severity ?? undefined })));
  const severe = alerts.some((a) => /warning/i.test(a.event) || a.severity === 'Severe' || a.severity === 'Extreme');
  return (
    <Link
      href={conditionsTabHref('alerts')}
      className={`panel flex min-h-11 flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm no-underline ${
        severe ? 'border-l-4 border-danger-bright bg-danger/10' : 'border-l-4 border-warn bg-warn/10'
      }`}
    >
      <span className="font-heading uppercase tracking-wide">
        {alerts.length} active alert{alerts.length === 1 ? '' : 's'}
        {headline ? <span className="ml-2 font-normal normal-case text-ink">· {headline}</span> : null}
      </span>
      <span className="text-xs font-bold text-yellow">View alerts ›</span>
    </Link>
  );
}