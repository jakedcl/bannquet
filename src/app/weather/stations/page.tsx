import { Suspense } from 'react';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import PageWrapper from '@/components/ui/PageWrapper';
import { Card } from '@/components/hub/Card';
import { StationsReport } from '@/components/weather/StationsReport';
import { loadWeatherExtremes } from '@/lib/weather-extremes';
import { loadFailed } from '@/lib/load-error';
import { HubPage } from '@/components/hub/Page';
import { ViewOnMapLink } from '@/components/map/ViewOnMapLink';
import { Switcher } from '@/components/hub/Switcher';
import { AllStationsTable, CameraStationsTable, RiverStationsTable, TideStationsTable } from '@/components/weather/WaterStationsTable';
import { webcamPosition } from '@/lib/mountain-weather/place-webcams';
import { standaloneWebcams, webcamPagePath } from '@/lib/mountain-weather/webcams';
import { loadMountainGauges } from '@/lib/fishing/usgs';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { stationKind, stationWhere } from '@/lib/mountain-weather/station-kinds';
import { stationPagePath, stationSourceLink } from '@/lib/mountain-weather/station-links';
import {
  cameraStationRows, cameraToAll, parseStationsView, riverStationRows, riverToAll, tideStationRows, tideToAll, type AllStationRow, type StationsView,
} from '@/lib/mountain-weather/water-stations';

export const metadata = { title: 'Stations' };

export const dynamic = 'force-dynamic';

export default async function StationsPage({ searchParams }: { searchParams: Promise<{ kind?: string | string[] }> }) {
  const kindParam = (await searchParams).kind;
  const view = parseStationsView(kindParam);
  const rawKind = Array.isArray(kindParam) ? kindParam[0] : kindParam;
  return (
    <PageWrapper>
      <HubPage title="Stations" width="4xl" trailing={<ViewOnMapLink mapId="weather" />}>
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
        <Suspense fallback={<WeatherLoading label="Stations" />}>
          <LiveStations view={view} rawKind={rawKind} />
        </Suspense>
      </HubPage>
    </PageWrapper>
  );
}

async function LiveStations({ view, rawKind }: { view: StationsView; rawKind?: string }) {
  if (view === 'rivers' || view === 'tides') return <WaterStations view={view} />;
  if (view === 'cameras') return <Cameras />;
  if (view === 'all') return <AllStations />;
  let report: Awaited<ReturnType<typeof loadWeatherExtremes>> | null = null;
  let error: string | null = null;
  try {
    report = await loadWeatherExtremes();
  } catch (err) {
    error = loadFailed('stations', err, 'The stations did not load. Try again in a minute.');
  }

  return error || !report ? (
    <Card title="Stations">
      <p className="text-sm font-bold">{error ?? 'The stations did not load.'}</p>
    </Card>
  ) : (
    <StationsReport report={report} initialKind={rawKind === 'snow' ? 'Snow' : undefined} />
  );
}

/** A camera with its pin: its own coordinates, or its first station's. */
function withPosition<T extends Parameters<typeof webcamPosition>[0]>(cam: T): T & { lat: number | null; lon: number | null } {
  const pos = webcamPosition(cam);
  return { ...cam, lat: pos?.lat ?? null, lon: pos?.lon ?? null };
}

async function loadRivers() {
  try {
    return { rows: riverStationRows(await loadMountainGauges(), Date.now()), error: null };
  } catch (err) {
    return { rows: [], error: loadFailed('river gauges', err, 'The river gauges did not load. Try again in a minute.') };
  }
}

async function WaterStations({ view }: { view: 'rivers' | 'tides' }) {
  if (view === 'tides') {
    return (
      <Card title={`Tide stations (${tideStationRows().length})`}>
        <p className="text-xs text-ink-2">
          NOAA tide stations that have an instrument of their own. Open one for its live water level, wind and water temperature. Stations
          that only publish predicted tides are tide tables, not measurements.
        </p>
        <TideStationsTable rows={tideStationRows()} />
      </Card>
    );
  }
  const { rows, error } = await loadRivers();
  return (
    <Card title={`River gauges (${rows.length})`}>
      <p className="text-xs text-ink-2">
        US Geological Survey gauges on mountain and fishing streams. Each number is the gauge&rsquo;s own latest reading; open one for its history.
      </p>
      {error ? <p className="text-sm font-bold">{error}</p> : <RiverStationsTable rows={rows} />}
    </Card>
  );
}

async function AllStations() {
  let weather: AllStationRow[] = [];
  try {
    const report = await loadWeatherExtremes();
    weather = report.stations.map((s) => ({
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
      lat: stationLocation(s.stationId)?.lat ?? null,
      lng: stationLocation(s.stationId)?.lon ?? null,
    }));
  } catch (err) {
    loadFailed('stations', err, 'The weather stations did not load.');
  }
  const { rows: rivers } = await loadRivers();
  const cameras = cameraStationRows(standaloneWebcams().map(withPosition), webcamPagePath);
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

function Cameras() {
  const rows = cameraStationRows(standaloneWebcams().map(withPosition), webcamPagePath);
  return (
    <Card title={`Cameras (${rows.length})`}>
      <p className="text-xs text-ink-2">
        Cameras with no weather station of their own. Each is named for what it shows and who runs it. A camera mounted at a weather station
        (the four New York Mesonet site cameras) is on that station&rsquo;s row in Weather.
      </p>
      <CameraStationsTable rows={rows} />
    </Card>
  );
}
