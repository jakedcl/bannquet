import { Suspense } from 'react';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import { tagClass, type TagKind } from '@/components/hub/Button';
import { readNwsAlertsActiveNe, NWS_ALERTS_ACTIVE_NE_DEF } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import type { NwsAlertSummary } from '@/lib/mountain-weather/map-types';
import { Switcher } from '@/components/hub/Switcher';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { AvalancheSection } from '@/components/mountain-weather/AvalancheSection';
import { readAvalancheHub } from '@/lib/mountain-weather/read-place-avalanche';
import { ADVISORIES, ADVISORIES_CHECKED, ADVISORIES_SOURCE, WATER_BODIES } from '@/lib/fishing/advisories';
import { alertShownIn, alertWhere, parseAlertsView, type AlertsView } from '@/lib/mountain-weather/alert-where';
import { RegionalBulletinsSection } from '@/components/weather/RegionalBulletins';
import { ViewOnMapLink } from '@/components/map/ViewOnMapLink';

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

export default async function AlertsPage({ searchParams }: { searchParams: Promise<{ where?: string | string[] }> }) {
  const view = parseAlertsView((await searchParams).where);
  return (
    <PageWrapper>
      <HubPage title="Alerts" width="4xl" trailing={<ViewOnMapLink mapId="weather" />}>
        <Switcher
          label="Which alerts"
          value={view}
          items={[
            { id: 'all', label: 'All', href: '/weather/alerts', icon: 'alert' },
            { id: 'land', label: 'Land', href: '/weather/alerts?where=land', icon: 'mountain' },
            { id: 'water', label: 'Water', href: '/weather/alerts?where=water', icon: 'water' },
          ]}
          className="mb-4"
        />
        <p className="text-sm text-ink-2">
          Every official warning in one place: National Weather Service warnings, watches and advisories in New York, Vermont,
          New Hampshire and Maine
          {view !== 'water' ? ', the avalanche centers\u2019 forecasts' : ''}
          {view !== 'land' ? ', and fish consumption advisories' : ''}. Land and Water each also show alerts that matter to both, such as floods and high wind.
        </p>
        <Suspense fallback={<WeatherLoading label="Alerts" />}>
          <ActiveAlerts view={view} />
        </Suspense>
        {view !== 'water' ? (
          <Suspense fallback={<WeatherLoading label="Avalanche" />}>
            <AvalancheAlerts />
          </Suspense>
        ) : null}
        {view !== 'land' ? <FishAdvisories /> : null}
        {view !== 'water' ? <RegionalBulletinsSection /> : null}
      </HubPage>
    </PageWrapper>
  );
}

async function ActiveAlerts({ view }: { view: AlertsView }) {
  const result = await readNwsAlertsActiveNe();
  if (result.status === 'error' || !result.data) {
    return <Notice>The alerts did not load. They come from the National Weather Service; try again in a minute.</Notice>;
  }
  const alerts = result.data.alerts.filter((alert) => alertShownIn(alertWhere(alert.event), view));
  if (alerts.length === 0) {
    return <Notice>No active weather alerts {view === 'all' ? 'in the Northeast' : `on the ${view} side`} right now.</Notice>;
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
          <ListRow href="/weather/snow#avalanche" title="Snow and avalanche" subtitle="Avalanche center forecasts and NWS avalanche weather guidance" />
        </ListGroup>
      </Card>
    </section>
  );
}

function FishAdvisories() {
  return (
    <section className="mt-5 space-y-3">
      <h2 className="font-heading text-lg uppercase">Fish consumption</h2>
      <Card title="New York City marine waters">
        <p className="mb-3 text-xs text-ink-2">
          New York State Department of Health advice on how often to eat fish caught here. Sensitive means people who can become pregnant
          (under 50) and children under 15. Checked {ADVISORIES_CHECKED};{' '}
          <a href={ADVISORIES_SOURCE} className="font-bold underline" target="_blank" rel="noopener noreferrer">
            read the source
          </a>
          .
        </p>
        <div className="space-y-4">
          {WATER_BODIES.map((water) => (
            <div key={water.id} className="text-sm">
              <p className="font-bold">{water.name}</p>
              <ul className="mt-1 space-y-1">
                {ADVISORIES.filter((row) => row.waterId === water.id).map((row) => (
                  <li key={row.id} className="text-xs">
                    <strong>{row.fish}:</strong> {row.general}; sensitive: {row.sensitive}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}
