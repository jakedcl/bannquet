import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { DirectoryAsyncFallback } from '@/components/hub/DirectoryAsync';
import { Card } from '@/components/hub/Card';
import { RiverStationsPanel } from '@/components/weather/stations/RiverStationsPanel';
import { StationsBrowseShell } from '@/components/weather/stations/StationsBrowseShell';
import { StationsMapPanel } from '@/components/weather/stations/StationsMapPanel';
import { TideStationsPanel } from '@/components/weather/stations/TideStationsPanel';
import { WeatherStationsPanel } from '@/components/weather/stations/WeatherStationsPanel';
import { AllStationsTable } from '@/components/weather/WaterStationsTable';
import { Switcher } from '@/components/hub/Switcher';
import { loadRiverStationPanelRows } from '@/lib/mountain-weather/stations-panel-data';
import { parseStationsDisplayMode } from '@/lib/mountain-weather/stations-display';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { stationKind, stationWhere } from '@/lib/mountain-weather/station-kinds';
import { stationPagePath, stationSourceLink } from '@/lib/mountain-weather/station-links';
import {
  parseStationsView,
  riverToAll,
  tideToAll,
  type AllStationRow,
  type StationsView,
} from '@/lib/mountain-weather/water-stations';
import { tideStationRowsCatalog } from '@/lib/mountain-weather/water-stations.server';
import { loadWeatherExtremes } from '@/lib/weather-extremes';
import { loadFailed } from '@/lib/load-error';
import { conditionsTabHref, webcamsHubHref } from '@/lib/conditions/hub-paths';

export async function StationsTabPanel({
  kind,
  display: displayRaw,
}: {
  kind?: string | string[];
  display?: string | string[];
}) {
  const view = parseStationsView(kind);
  const display = parseStationsDisplayMode(displayRaw, view);
  const rawKind = Array.isArray(kind) ? kind[0] : kind;

  if (view === 'cameras') {
    redirect(webcamsHubHref(display === 'list' ? 'list' : display));
  }

  const kindSwitcher = (
    <Switcher
      label="Kinds of station"
      value={view}
      items={[
        { id: 'weather', label: 'Weather', href: conditionsTabHref('stations'), icon: 'station' },
        { id: 'rivers', label: 'Rivers', href: conditionsTabHref('stations', { kind: 'rivers' }), icon: 'water' },
        { id: 'tides', label: 'Tides', href: conditionsTabHref('stations', { kind: 'tides' }), icon: 'tide' },
        { id: 'all', label: 'All', href: conditionsTabHref('stations', { kind: 'all' }), icon: 'grid' },
      ]}
      className="mb-4"
    />
  );

  return (
    <StationsBrowseShell
      embedded
      stationsView={view}
      display={display}
      kindSwitcher={kindSwitcher}
      listPanel={
        display === 'list' ? (
          <Suspense fallback={<DirectoryAsyncFallback label="Stations" />}>
            <LiveStations view={view} rawKind={rawKind} />
          </Suspense>
        ) : null
      }
      mapPanel={(
        <Suspense fallback={<DirectoryAsyncFallback label="Stations map" />}>
          <StationsMapPanel view={view} />
        </Suspense>
      )}
      cardsPanel={null}
    />
  );
}

async function LiveStations({ view, rawKind }: { view: StationsView; rawKind?: string }) {
  if (view === 'rivers') return <RiverStationsPanel />;
  if (view === 'tides') return <TideStationsPanel />;
  if (view === 'all') return <AllStations />;
  return <WeatherStationsPanel initialKind={rawKind === 'snow' ? 'Snow' : undefined} />;
}

async function AllStations() {
  let weather: AllStationRow[] = [];
  try {
    const report = await loadWeatherExtremes();
    weather = await Promise.all(
      report.stations.map(async (s) => {
        const loc = await stationLocation(s.stationId);
        return {
          key: `weather-${s.source ?? 'NWS'}-${s.stationId}`,
          name: s.name,
          kind: stationKind(s),
          where: stationWhere(s),
          main: s.temperature == null ? '—' : `${s.temperature} °F`,
          ageMinutes: s.ageMinutes ?? null,
          observedAt: s.observedAt ?? null,
          href: stationPagePath(s.stationId),
          sourceLabel: stationSourceLink(s).label,
          sourceHref: stationSourceLink(s).href,
          lat: loc?.lat ?? null,
          lng: loc?.lon ?? null,
        };
      }),
    );
  } catch (err) {
    loadFailed('stations', err, 'The weather stations did not load.');
  }
  const { rows: rivers } = await loadRiverStationPanelRows();
  const all = [...weather, ...rivers.map(riverToAll), ...(await tideStationRowsCatalog()).map(tideToAll)];
  return (
    <Card title={`All stations (${all.length})`}>
      <p className="text-xs text-ink-2">
        Every measuring station on one list. Pick a kind above for its own columns.
      </p>
      <AllStationsTable rows={all} />
    </Card>
  );
}