import { COOPS_NE_TIDE_CATALOG, coopsStationHref, type CoopsLiveProduct, type CoopsTideStation } from '@/lib/fishing/coops-tide-catalog';
import { plainWaterName, type GaugeView } from '@/lib/fishing/readings';

/** Which list the Stations page shows. */
export type StationsView = 'weather' | 'rivers' | 'tides' | 'cameras';

export const STATIONS_VIEWS: StationsView[] = ['weather', 'rivers', 'tides', 'cameras'];

export function parseStationsView(value: string | string[] | undefined): StationsView {
  const first = Array.isArray(value) ? value[0] : value;
  if (first === 'snow') return 'weather';
  return STATIONS_VIEWS.find((view) => view === first) ?? 'weather';
}

/** A USGS river gauge as a station row. Values are the gauge's own text; nothing is worked out here. */
export type RiverStationRow = {
  stationId: string;
  name: string;
  state: string | null;
  region: string;
  flow: string | null;
  height: string | null;
  temp: string | null;
  ageMinutes: number | null;
  observedAt: string | null;
  href: string;
  sourceHref: string;
  lat: number | null;
  lon: number | null;
};

export function riverStationRows(gauges: GaugeView[], nowMs: number): RiverStationRow[] {
  return gauges.map((gauge) => {
    const at = gauge.updatedAt ? Date.parse(gauge.updatedAt) : NaN;
    return {
      stationId: gauge.site,
      name: plainWaterName(gauge.name),
      state: gauge.state,
      region: gauge.region,
      flow: gauge.flow,
      height: gauge.height,
      temp: gauge.temp,
      ageMinutes: Number.isFinite(at) ? Math.max(0, Math.round((nowMs - at) / 60000)) : null,
      observedAt: gauge.updatedAt,
      href: `/fishing/${gauge.site}`,
      sourceHref: gauge.usgsHref,
      lat: gauge.lat,
      lon: gauge.lon,
    };
  });
}

const LIVE_LABEL: Record<CoopsLiveProduct, string> = {
  water_level: 'Water level',
  meteorological: 'Wind and air',
  water_temperature: 'Water temperature',
};

/**
 * A NOAA tide station that has a live instrument. Stations with only published tide predictions have nothing to measure,
 * so they are not stations here: their tide tables are forecasts. The live numbers are on the station's own page.
 */
export type TideStationRow = {
  stationId: string;
  name: string;
  state: string;
  instruments: string[];
  href: string;
  sourceHref: string;
  lat: number;
  lon: number;
};

function titleCase(name: string): string {
  return name.toLowerCase().replace(/(^|[\s(/-])([a-z])/g, (_m, lead: string, ch: string) => lead + ch.toUpperCase());
}

export function tideStationRows(): TideStationRow[] {
  return tideStationRowsFrom(COOPS_NE_TIDE_CATALOG);
}

export function tideStationRowsFrom(stations: readonly CoopsTideStation[]): TideStationRow[] {
  return stations.filter((station) => station.live.length > 0)
    .map((station) => ({
      stationId: station.id,
      name: titleCase(station.name),
      state: station.state,
      instruments: station.live.map((product) => LIVE_LABEL[product]),
      href: `/fishing/saltwater/station/${station.id}`,
      sourceHref: coopsStationHref(station.id),
      lat: station.lat,
      lon: station.lon,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** A camera with no station of its own. A camera mounted at a station is shown on that station's row instead. */
export type CameraStationRow = {
  id: string;
  name: string;
  state: string;
  elevationFt: number | null;
  operator: string;
  hostCredit: string | null;
  manual: boolean;
  stillUrl: string | null;
  presentation: string;
  href: string;
  viewUrl: string;
  lat: number | null;
  lng: number | null;
};

export function cameraStationRows(
  cams: Array<{ id: string; name: string; lat: number | null; lon: number | null; state: string; elevationFt: number | null; operator: string; hostCredit: string | null; kind: 'measured' | 'manual'; viewUrl: string; stillUrl?: string | null; presentation?: string }>,
  pagePath: (id: string) => string,
): CameraStationRow[] {
  return cams
    .map((cam) => ({
      id: cam.id,
      name: cam.name,
      state: cam.state,
      elevationFt: cam.elevationFt,
      operator: cam.operator,
      hostCredit: cam.hostCredit,
      manual: cam.kind === 'manual',
      stillUrl: cam.stillUrl ?? null,
      presentation: cam.presentation ?? 'link',
      href: pagePath(cam.id),
      viewUrl: cam.viewUrl,
      lat: cam.lat,
      lng: cam.lon,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
