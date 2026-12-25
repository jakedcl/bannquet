import { Suspense } from 'react';
import { Card } from '@/components/hub/Card';
import { Notice } from '@/components/hub/Notice';
import { StationsDirectoryMap } from '@/components/weather/stations/StationsDirectoryMapLazy';
import {
  cameraStationPins,
  riverStationPins,
  tideStationPins,
} from '@/lib/mountain-weather/stations-directory-map';
import { weatherStationPins } from '@/lib/mountain-weather/stations-directory-map-pins.server';
import { loadRiverStationPanelRows, standaloneCameraDefs } from '@/lib/mountain-weather/stations-panel-data';
import { cameraStationRows } from '@/lib/mountain-weather/water-stations';
import { tideStationRowsCatalog } from '@/lib/mountain-weather/water-stations.server';
import { loadWeatherExtremes } from '@/lib/weather-extremes';
import { webcamPagePath } from '@/lib/mountain-weather/webcams';
import { loadFailed } from '@/lib/load-error';
import type { StationsView } from '@/lib/mountain-weather/water-stations';

export async function StationsMapPanel({ view }: { view: StationsView }) {
  if (view === 'cameras') return <CameraMap />;
  if (view === 'rivers') return <RiverMap />;
  if (view === 'tides') return <TideMap />;
  if (view === 'all') return <AllMap />;
  return <WeatherMap />;
}

async function WeatherMap() {
  let pins: Awaited<ReturnType<typeof weatherStationPins>> = [];
  let error: string | null = null;
  try {
    const report = await loadWeatherExtremes();
    pins = await weatherStationPins(report.stations);
  } catch (err) {
    error = loadFailed('stations', err, 'The weather stations did not load.');
  }
  if (error) {
    return (
      <Card title="Map">
        <Notice tone="warn">{error}</Notice>
      </Card>
    );
  }
  return (
    <Suspense fallback={null}>
      <StationsDirectoryMap view="weather" pins={pins} placeholder="Weather station, town or ID" />
    </Suspense>
  );
}

async function RiverMap() {
  const { rows, error } = await loadRiverStationPanelRows();
  if (error) {
    return (
      <Card title="Map">
        <Notice tone="warn">{error}</Notice>
      </Card>
    );
  }
  return (
    <Suspense fallback={null}>
      <StationsDirectoryMap view="rivers" pins={riverStationPins(rows)} placeholder="Gauge, river or site number" />
    </Suspense>
  );
}

async function TideMap() {
  const pins = tideStationPins(await tideStationRowsCatalog());
  return (
    <Suspense fallback={null}>
      <StationsDirectoryMap view="tides" pins={pins} placeholder="Tide station, town or ID" />
    </Suspense>
  );
}

async function CameraMap() {
  const rows = cameraStationRows(await standaloneCameraDefs(), webcamPagePath);
  return (
    <Suspense fallback={null}>
      <StationsDirectoryMap view="cameras" pins={cameraStationPins(rows)} placeholder="Camera, mountain or state" />
    </Suspense>
  );
}

async function AllMap() {
  const cameraRows = cameraStationRows(await standaloneCameraDefs(), webcamPagePath);
  let pins = [...tideStationPins(await tideStationRowsCatalog()), ...cameraStationPins(cameraRows)];
  let error: string | null = null;
  try {
    const [report, rivers] = await Promise.all([loadWeatherExtremes(), loadRiverStationPanelRows()]);
    pins = [
      ...(await weatherStationPins(report.stations)),
      ...riverStationPins(rivers.rows),
      ...pins,
    ];
  } catch (err) {
    error = loadFailed('stations', err, 'Stations did not load for the map.');
  }
  if (error) {
    return (
      <Card title="Map">
        <Notice tone="warn">{error}</Notice>
      </Card>
    );
  }
  return (
    <Suspense fallback={null}>
      <StationsDirectoryMap view="all" pins={pins} placeholder="Station, camera or town" />
    </Suspense>
  );
}