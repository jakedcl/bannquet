import Link from 'next/link';
import { conditionsTabHref } from '@/lib/conditions/hub-paths';
import { alertsStripMiddleCopy } from '@/lib/conditions/alerts-strip-summary';
import { readNwsAlertsActiveNeSummaries } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';

/** Quiet when clear; one compact row when NWS has active alerts in the Northeast. */
export async function ConditionsAlertsStrip() {
  const result = await readNwsAlertsActiveNeSummaries();
  if (result.status !== 'ok' || !result.data) return null;
  const alerts = result.data.alerts;
  if (alerts.length === 0) return null;

  const severe = alerts.some((a) => /warning/i.test(a.event) || a.severity === 'Severe' || a.severity === 'Extreme');
  const { mobile, desktopMd, desktopLg } = alertsStripMiddleCopy(alerts);
  return (
    <Link
      href={conditionsTabHref('alerts')}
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
        {alerts.length} active alert{alerts.length === 1 ? '' : 's'}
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