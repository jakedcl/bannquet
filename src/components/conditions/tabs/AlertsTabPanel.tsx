import { Suspense } from 'react';
import { DirectoryAsyncFallback } from '@/components/hub/DirectoryAsync';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import { tagClass, type TagKind } from '@/components/hub/Button';
import { readNwsAlertsActiveNe, NWS_ALERTS_ACTIVE_NE_DEF } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import type { NwsAlertSummary, NwsAlertsBundle } from '@/lib/mountain-weather/map-types';
import { Switcher } from '@/components/hub/Switcher';
import { AlertsDirectoryMap } from '@/components/conditions/AlertsDirectoryMap';
import { alertWhere } from '@/lib/mountain-weather/alert-where';
import { ScrollToAlert } from '@/components/conditions/ScrollToAlert';
import { alertKey, alertRowId, parseAlertFocus } from '@/lib/conditions/alert-focus';
import { alertsTabHref } from '@/lib/conditions/hub-paths';
import {
  alertsCategoryShowsAvalanche,
  alertsCategoryShowsNws,
  nwsAlertMatchesCategory,
  parseAlertsCategory,
  type AlertsCategory,
} from '@/lib/conditions/alerts-category';
import { AvalancheAlertsOverview } from '@/components/conditions/tabs/AvalancheAlertsOverview';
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

function filterBundle(bundle: NwsAlertsBundle, category: AlertsCategory): NwsAlertsBundle {
  const alerts = bundle.alerts.filter((alert) => nwsAlertMatchesCategory(alert.event, category));
  const keep = new Set(alerts.map((alert) => alert.id));
  const features = bundle.mapGeoJson.features.filter((feature) => {
    const props = feature.properties as { id?: string; event?: string } | null;
    const id = props?.id ?? (typeof feature.id === 'string' ? feature.id : null);
    if (id && keep.has(id)) return true;
    const event = props?.event ?? 'Alert';
    return nwsAlertMatchesCategory(event, category);
  });
  return {
    alerts,
    mapGeoJson: { ...bundle.mapGeoJson, features },
    legend: bundle.legend.filter((row) => nwsAlertMatchesCategory(row.event, category)),
  };
}

export function AlertsTabPanel({
  display: displayRaw,
  category: categoryRaw,
  alert: alertRaw,
}: {
  display?: string | string[];
  category?: string | string[];
  /** Alerts to scroll to and highlight, from a place page or search. */
  alert?: string | string[];
}) {
  const display = parseAlertsDisplay(displayRaw);
  const category = parseAlertsCategory(categoryRaw);
  const focus = parseAlertFocus(alertRaw);
  const showNws = alertsCategoryShowsNws(category);
  const showAvalanche = alertsCategoryShowsAvalanche(category);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Switcher
          label="Alert category"
          value={category}
          items={[
            { id: 'all', label: 'All', href: alertsTabHref('all', { display }), icon: 'grid' },
            { id: 'weather', label: 'Weather', href: alertsTabHref('weather', { display }), icon: 'station' },
            { id: 'fishing', label: 'Fishing', href: alertsTabHref('fishing', { display }), icon: 'water' },
            { id: 'avalanche', label: 'Avalanche', href: alertsTabHref('avalanche', { display }), icon: 'snow' },
          ]}
        />
      </div>

      {/* A linked alert is scrolled to, so nothing may load in above it: avalanche bulletins go below instead. */}
      {showAvalanche && !(focus.size > 0 && showNws) ? (
        <Suspense fallback={<DirectoryAsyncFallback label="Avalanche" />}>
          <AvalancheAlertsOverview slot={showNws ? 'top' : 'only'} />
        </Suspense>
      ) : null}

      {showNws ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Switcher
            label="Alerts view"
            value={display}
            items={[
              { id: 'list', label: 'List', href: alertsTabHref(category, { display: 'list' }), icon: 'list' },
              { id: 'map', label: 'Map', href: alertsTabHref(category, { display: 'map' }), icon: 'map' },
            ]}
          />
          <Link href={`${MAP_HUB_HREF}?layers=alerts`} className="text-sm font-bold underline">
            Overlay on site map
          </Link>
        </div>
      ) : null}

      {showNws ? (
        <Suspense fallback={<DirectoryAsyncFallback label="Alerts" />}>
          <ActiveAlerts display={display} category={category} focus={focus} />
        </Suspense>
      ) : null}

      {showAvalanche && showNws ? (
        <Suspense fallback={null}>
          <AvalancheAlertsOverview slot={focus.size > 0 ? 'only' : 'bottom'} />
        </Suspense>
      ) : null}
    </div>
  );
}

async function ActiveAlerts({
  display,
  category,
  focus,
}: {
  display: 'list' | 'map';
  category: AlertsCategory;
  focus: Set<string>;
}) {
  const result = await readNwsAlertsActiveNe();
  if (result.status === 'error' || !result.data) {
    return <Notice>The alerts did not load. They come from the National Weather Service; try again in a minute.</Notice>;
  }
  const bundle = filterBundle(result.data, category);
  const alerts = bundle.alerts;
  if (alerts.length === 0) {
    const empty =
      category === 'fishing'
        ? 'No active marine or fishing-related alerts right now.'
        : category === 'weather'
          ? 'No active land or winter weather alerts right now.'
          : 'No active weather alerts for the Northeast right now.';
    return <Notice>{empty}</Notice>;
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
  const groups = ORDER.map((level) => ({ level, rows: alerts.filter((alert) => levelOf(alert.event) === level) }));
  const firstFocused = groups.flatMap((group) => group.rows).find((alert) => focus.has(alertKey(alert.id)));
  return (
    <div className="space-y-5">
      {firstFocused ? <ScrollToAlert rowId={alertRowId(firstFocused.id)} /> : null}
      {focus.size > 0 && !firstFocused ? (
        <Notice>The alert you opened is not in the current list. It may have ended or been replaced by a newer one.</Notice>
      ) : null}
      {groups.map(({ level, rows }) => {
        if (rows.length === 0) return null;
        return (
          <Card key={level} title={`${PLURAL[level]} (${rows.length})`}>
            <ul className="space-y-4">
              {rows.map((alert) => {
                const fishing = alertWhere(alert.event) === 'Water';
                const focused = focus.has(alertKey(alert.id));
                return (
                  <li
                    key={alert.id}
                    id={alertRowId(alert.id)}
                    tabIndex={focused ? -1 : undefined}
                    className={`text-sm ${focused ? 'rounded-panel border-2 border-warn bg-warn-soft p-3 outline-none' : ''}`}
                  >
                    <p className="flex flex-wrap items-center gap-2">
                      <span className={tagClass(TAG[level])}>{level}</span>
                      {fishing ? <span className={tagClass('outline')}>FISHING</span> : null}
                      <strong className="font-heading uppercase [overflow-wrap:anywhere]">{alert.event}</strong>
                      {when(alert) ? <span className="text-xs text-ink-2">{when(alert)}</span> : null}
                    </p>
                    {alert.headline ? <p className="mt-1 [overflow-wrap:anywhere]">{alert.headline}</p> : null}
                    {alert.areaDesc ? <p className="mt-1 text-xs text-ink-2 [overflow-wrap:anywhere]">{alert.areaDesc}</p> : null}
                  </li>
                );
              })}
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