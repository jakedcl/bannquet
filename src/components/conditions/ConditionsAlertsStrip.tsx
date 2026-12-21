import Link from 'next/link';
import { conditionsTabHref } from '@/lib/conditions/hub-paths';
import { readNwsAlertsActiveNeSummaries } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import { alertLabel } from '@/lib/weather-glance';

/** Quiet when clear; one compact row when NWS has active alerts in the Northeast. */
export async function ConditionsAlertsStrip() {
  const result = await readNwsAlertsActiveNeSummaries();
  if (result.status !== 'ok' || !result.data) return null;
  const alerts = result.data.alerts;
  if (alerts.length === 0) return null;

  const headline = alertLabel(alerts.map((a) => ({ event: a.event, severity: a.severity ?? undefined })));
  const severe = alerts.some((a) => /warning/i.test(a.event) || a.severity === 'Severe' || a.severity === 'Extreme');
  return (
    <Link
      href={conditionsTabHref('alerts')}
      aria-live="polite"
      className={`flex min-h-10 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-panel border border-hairline px-3 py-2 text-sm no-underline ${
        severe ? 'border-l-4 border-l-danger bg-danger/5' : 'border-l-4 border-l-warn bg-warn-soft/40'
      }`}
    >
      <span className="min-w-0 font-heading text-xs font-bold uppercase tracking-wide text-danger">
        {alerts.length} active alert{alerts.length === 1 ? '' : 's'}
        {headline ? <span className="ml-2 font-normal normal-case text-ink">· {headline}</span> : null}
      </span>
      <span className="shrink-0 text-xs font-bold text-ink underline decoration-danger/40 underline-offset-2">
        View alerts →
      </span>
    </Link>
  );
}