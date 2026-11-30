import { Suspense } from 'react';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import { tagClass, type TagKind } from '@/components/hub/Button';
import { readNwsAlertsActiveNe, NWS_ALERTS_ACTIVE_NE_DEF } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import type { NwsAlertSummary } from '@/lib/mountain-weather/map-types';

export const metadata = { title: 'Alerts' };

export const dynamic = 'force-dynamic';

const ORDER = ['Warning', 'Watch', 'Advisory', 'Statement'] as const;
type Level = (typeof ORDER)[number];

function levelOf(event: string): Level {
  if (/warning/i.test(event)) return 'Warning';
  if (/watch/i.test(event)) return 'Watch';
  if (/advisory/i.test(event)) return 'Advisory';
  return 'Statement';
}

const PLURAL: Record<Level, string> = { Warning: 'Warnings', Watch: 'Watches', Advisory: 'Advisories', Statement: 'Statements' };

const TAG: Record<Level, TagKind> = { Warning: 'arrow', Watch: 'arrow', Advisory: 'outline', Statement: 'outline' };

function when(alert: NwsAlertSummary): string | null {
  const to = alert.expires ?? alert.ends;
  if (!to) return null;
  const date = new Date(to);
  if (Number.isNaN(date.getTime())) return null;
  return `until ${date.toLocaleString('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: '2-digit' })} ET`;
}

export default function AlertsPage() {
  return (
    <PageWrapper>
      <HubPage title="Alerts" width="4xl">
        <p className="text-sm text-ink-2">
          Active National Weather Service warnings, watches and advisories in New York, Vermont, New Hampshire and
          Maine.
        </p>
        <Suspense fallback={<WeatherLoading label="Alerts" />}>
          <ActiveAlerts />
        </Suspense>
      </HubPage>
    </PageWrapper>
  );
}

async function ActiveAlerts() {
  const result = await readNwsAlertsActiveNe();
  if (result.status === 'error' || !result.data) {
    return <Notice>The alerts did not load. They come from the National Weather Service; try again in a minute.</Notice>;
  }
  const alerts = result.data.alerts;
  if (alerts.length === 0) {
    return <Notice>No active alerts in the Northeast right now.</Notice>;
  }
  return (
    <div className="space-y-5">
      {ORDER.map((level) => {
        const rows = alerts.filter((alert) => levelOf(alert.event) === level);
        if (rows.length === 0) return null;
        return (
          <Card key={level} title={`${PLURAL[level]} (${rows.length})`}>
            <ul className="space-y-4">
              {rows.map((alert) => (
                <li key={alert.id} className="text-sm">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className={tagClass(TAG[level])}>{level}</span>
                    <strong className="font-heading uppercase [overflow-wrap:anywhere]">{alert.event}</strong>
                    {when(alert) ? <span className="text-xs text-ink-2">{when(alert)}</span> : null}
                  </p>
                  {alert.headline ? <p className="mt-1 [overflow-wrap:anywhere]">{alert.headline}</p> : null}
                  {alert.areaDesc ? <p className="mt-1 text-xs text-ink-2 [overflow-wrap:anywhere]">{alert.areaDesc}</p> : null}
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
      <p className="text-xs text-ink-2">
        Source: {NWS_ALERTS_ACTIVE_NE_DEF.org}, refreshed every few minutes.
      </p>
    </div>
  );
}
