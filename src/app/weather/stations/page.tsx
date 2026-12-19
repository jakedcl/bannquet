import { Suspense } from 'react';
import { DirectoryAsyncFallback } from '@/components/hub/DirectoryAsync';
import { Card } from '@/components/hub/Card';
import PageWrapper from '@/components/ui/PageWrapper';
import { CameraStationsPanel } from '@/components/weather/stations/CameraStationsPanel';
import { RiverStationsPanel } from '@/components/weather/stations/RiverStationsPanel';
import { StationsBrowseShell } from '@/components/weather/stations/StationsBrowseShell';
import { StationsMapPanel } from '@/components/weather/stations/StationsMapPanel';
import { TideStationsPanel } from '@/components/weather/stations/TideStationsPanel';
import { WeatherStationsPanel } from '@/components/weather/stations/WeatherStationsPanel';
import { AllStationsTable } from '@/components/weather/WaterStationsTable';
import { Switcher } from '@/components/hub/Switcher';
import { loadRiverStationPanelRows, standaloneCameraDefs } from '@/lib/mountain-weather/stations-panel-data';
import { parseStationsDisplayMode } from '@/lib/mountain-weather/stations-display';
import { webcamPagePath } from '@/lib/mountain-weather/webcams';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { stationKind, stationWhere } from '@/lib/mountain-weather/station-kinds';
import { stationPagePath, stationSourceLink } from '@/lib/mountain-weather/station-links';
import {
  cameraStationRows,
  cameraToAll,
  parseStationsView,
  riverToAll,
  tideStationRows,
  tideToAll,
  type AllStationRow,
  type StationsView,
} from '@/lib/mountain-weather/water-stations';
import { loadWeatherExtremes } from '@/lib/weather-extremes';
import { loadFailed } from '@/lib/load-error';

export const metadata = { title: 'Stations' };

export const dynamic = 'force-dynamic';

export default async function StationsPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string | string[]; display?: string | string[] }>;
}) {
  const query = await searchParams;
  const kindParam = query.kind;
  const view = parseStationsView(kindParam);
  const display = parseStationsDisplayMode(query.display, view);
  const rawKind = Array.isArray(kindParam) ? kindParam[0] : kindParam;

  const kindSwitcher = (
    <Switcher
      label="Kinds of station"
      value={view}
      items={[
        { id: 'weather', label: 'Weather', href: '/weather/stations', icon: 'station' },
        { id: 'rivers', label: 'Rivers', href: '/weather/stations?kind=rivers', icon: 'water' },
        { id: 'tides', label: 'Tides', href: '/weather/stations?kind=tides', icon: 'tide' },
        { id: 'cameras', label: 'Cameras', href: '/weather/stations?kind=cameras', icon: 'webcam' },
        { id: 'all', label: 'All', href: '/weather/stations?kind=all', icon: 'grid' },
      ]}
      className="mb-4"
    />
  );

  return (
    <PageWrapper>
      <StationsBrowseShell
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
        cardsPanel={
          view === 'cameras' ? (
            <Suspense fallback={<DirectoryAsyncFallback label="Cameras" />}>
              <CameraStationsPanel display="cards" />
            </Suspense>
          ) : null
        }
      />
    </PageWrapper>
  );
}

async function LiveStations({ view, rawKind }: { view: StationsView; rawKind?: string }) {
  if (view === 'rivers') return <RiverStationsPanel />;
  if (view === 'tides') return <TideStationsPanel />;
  if (view === 'cameras') return <CameraStationsPanel display="list" />;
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
  const cameras = cameraStationRows(await standaloneCameraDefs(), webcamPagePath);
  const all = [...weather, ...rivers.map(riverToAll), ...tideStationRows().map(tideToAll), ...cameras.map(cameraToAll)];
  return (
    <Card title={`All stations (${all.length})`}>
      <p className="text-xs text-ink-2">
        Every measuring station on one list, with only what they all have. Pick a kind above for its own columns.
      </p>
      <AllStationsTable rows={all} />
    </Card>
  );
}