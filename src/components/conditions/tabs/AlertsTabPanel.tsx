import { Suspense } from 'react';
import { DirectoryAsyncFallback } from '@/components/hub/DirectoryAsync';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import { tagClass, type TagKind } from '@/components/hub/Button';
import { readNwsAlertsActiveNe, NWS_ALERTS_ACTIVE_NE_DEF } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import type { NwsAlertSummary, NwsAlertsBundle } from '@/lib/mountain-weather/map-types';
import { Switcher } from '@/components/hub/Switcher';
import { AlertsDirectoryMap } from '@/components/conditions/AlertsDirectoryMap';
import { alertShownIn, alertWhere, parseAlertsView, type AlertsView } from '@/lib/mountain-weather/alert-where';
import { alertsViewHref, conditionsTabHref } from '@/lib/conditions/hub-paths';
import Link from 'next/link';
import { MAP_HUB_HREF } from '@/lib/maps/map-types';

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

function parseAlertsDisplay(raw?: string | string[]): 'list' | 'map' {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value === 'map' ? 'map' : 'list';
}

function alertsLayoutHref(view: AlertsView, display: 'list' | 'map'): string {
  const extra: Record<string, string> = {};
  if (view !== 'all') extra.where = view;
  if (display === 'map') extra.display = 'map';
  return conditionsTabHref('alerts', extra);
}

export function AlertsTabPanel({
  where,
  display: displayRaw,
}: {
  where?: string | string[];
  display?: string | string[];
}) {
  const view = parseAlertsView(where);
  const display = parseAlertsDisplay(displayRaw);
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Switcher
          label="Land or water"
          value={view}
          items={[
            { id: 'all', label: 'All', href: alertsLayoutHref('all', display), icon: 'grid' },
            { id: 'land', label: 'Land', href: alertsViewHref('land'), icon: 'mountain' },
            { id: 'water', label: 'Water', href: alertsViewHref('water'), icon: 'water' },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Switcher
            label="Alerts view"
            value={display}
            items={[
              { id: 'list', label: 'List', href: alertsLayoutHref(view, 'list'), icon: 'list' },
              { id: 'map', label: 'Map', href: alertsLayoutHref(view, 'map'), icon: 'map' },
            ]}
          />
          <Link href={`${MAP_HUB_HREF}?layers=alerts`} className="text-sm font-bold underline">
            Overlay on site map
          </Link>
        </div>
      </div>
      <Suspense fallback={<DirectoryAsyncFallback label="Alerts" />}>
        <ActiveAlerts view={view} display={display} />
      </Suspense>
    </>
  );
}

async function ActiveAlerts({ view, display }: { view: AlertsView; display: 'list' | 'map' }) {
  const result = await readNwsAlertsActiveNe();
  if (result.status === 'error' || !result.data) {
    return <Notice>The alerts did not load. They come from the National Weather Service; try again in a minute.</Notice>;
  }
  const bundle = filterBundle(result.data, view);
  const alerts = bundle.alerts;
  if (alerts.length === 0) {
    const side = view === 'all' ? 'Northeast' : view;
    return <Notice>No active weather alerts for {side} right now.</Notice>;
  }
  if (display === 'map') {
    return (
      <div className="space-y-3">
        <AlertsDirectoryMap alertMap={bundle} className="h-[min(70vh,520px)] w-full rounded-panel" />
        <p className="text-xs text-ink-2">
          Shaded areas use NWS alert geometry when available. Source: {NWS_ALERTS_ACTIVE_NE_DEF.org}.
        </p>
      </div>
    );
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

function filterBundle(data: NwsAlertsBundle, view: AlertsView): NwsAlertsBundle {
  const alerts = data.alerts.filter((alert) => alertShownIn(alertWhere(alert.event), view));
  const ids = new Set(alerts.map((a) => a.id));
  return {
    ...data,
    alerts,
    mapGeoJson: {
      type: 'FeatureCollection',
      features: data.mapGeoJson.features.filter((f) => ids.has(String(f.properties?.id ?? ''))),
    },
  };
}