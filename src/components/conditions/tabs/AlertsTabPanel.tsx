import { Suspense } from 'react';
import { DirectoryAsyncFallback } from '@/components/hub/DirectoryAsync';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import { tagClass, type TagKind } from '@/components/hub/Button';
import { readNwsAlertsActiveNe, NWS_ALERTS_ACTIVE_NE_DEF } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import type { NwsAlertSummary } from '@/lib/mountain-weather/map-types';
import { Switcher } from '@/components/hub/Switcher';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { AvalancheSection } from '@/components/mountain-weather/AvalancheSection';
import { readAvalancheHub } from '@/lib/mountain-weather/read-place-avalanche';
import { alertShownIn, alertWhere, parseAlertsView, type AlertsView } from '@/lib/mountain-weather/alert-where';
import { RegionalBulletinsSection } from '@/components/weather/RegionalBulletins';
import { ViewOnMapLink } from '@/components/map/ViewOnMapLink';
import { alertsViewHref, nowSubTabHref } from '@/lib/conditions/hub-paths';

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

export function AlertsTabPanel({ where }: { where?: string | string[] }) {
  const view = parseAlertsView(where);
  return (
  <>
    <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
      <ViewOnMapLink mapId="weather" />
    </div>
    <Switcher
      label="Which alerts"
      value={view}
      items={[
        { id: 'land', label: 'Land', href: alertsViewHref('land'), icon: 'mountain' },
        { id: 'water', label: 'Water', href: alertsViewHref('water'), icon: 'water' },
      ]}
      className="mb-4"
    />
    <Suspense fallback={<DirectoryAsyncFallback label="Alerts" />}>
      <ActiveAlerts view={view} />
    </Suspense>
    {view !== 'water' ? (
      <Suspense fallback={<DirectoryAsyncFallback label="Avalanche" />}>
        <AvalancheAlerts />
      </Suspense>
    ) : null}
    {view !== 'water' ? <RegionalBulletinsSection /> : null}
  </>
  );
}

async function ActiveAlerts({ view }: { view: AlertsView }) {
  const result = await readNwsAlertsActiveNe();
  if (result.status === 'error' || !result.data) {
    return <Notice>The alerts did not load. They come from the National Weather Service; try again in a minute.</Notice>;
  }
  const alerts = result.data.alerts.filter((alert) => alertShownIn(alertWhere(alert.event), view));
  if (alerts.length === 0) {
    return <Notice>No active weather alerts on the {view} side right now.</Notice>;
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

async function AvalancheAlerts() {
  let hub: Awaited<ReturnType<typeof readAvalancheHub>> | null = null;
  try {
    hub = await readAvalancheHub();
  } catch {
    hub = null;
  }
  return (
    <section className="mt-5 space-y-3">
      {hub ? (
        <AvalancheSection data={{ binding: { centers: ['MWAC', 'NYSAC'], bindReason: '' }, centers: [hub.mwac, hub.nysac], avg: null }} showAvg={false} />
      ) : (
        <Notice>The avalanche forecasts did not load. Try again in a minute.</Notice>
      )}
      <Card padded={false}>
        <ListGroup bare>
          <ListRow href={nowSubTabHref('snow')} title="Snow and avalanche" subtitle="Avalanche center forecasts and NWS avalanche weather guidance" />
        </ListGroup>
      </Card>
    </section>
  );
}

/** Compact alert count for the Now overview. */
export async function ActiveAlertsSummary() {
  const result = await readNwsAlertsActiveNe();
  if (result.status === 'error' || !result.data) {
    return <Notice tone="warn">Active alerts did not load.</Notice>;
  }
  const land = result.data.alerts.filter((a) => alertShownIn(alertWhere(a.event), 'land'));
  const warnings = land.filter((a) => levelOf(a.event) === 'Warning').length;
  const total = land.length;
  return (
    <Card title="Active alerts">
      <p className="text-sm">
        {total === 0 ? (
          'No active land alerts in the Northeast right now.'
        ) : (
          <>
            <strong>{total}</strong> active land alert{total === 1 ? '' : 's'}
            {warnings > 0 ? ` · ${warnings} warning${warnings === 1 ? '' : 's'}` : ''}.
          </>
        )}
      </p>
      <p className="mt-2">
        <a href={nowSubTabHref('alerts')} className="text-sm font-bold underline">
          Open alerts
        </a>
      </p>
    </Card>
  );
}