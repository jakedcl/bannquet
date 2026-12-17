import { MOUNTAIN_STATES } from '@/lib/mountain-weather/places';
import { placeHref } from '@/lib/mountain-weather/slugs';
import { alertChipAt } from '@/lib/mountain-weather/place-alerts';
import { readNwsAlertsActiveNe } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import { readNohrscStationSnowdepth } from '@/lib/mountain-weather/readers/nohrsc-station-snowdepth';
import { snowChipAt } from '@/lib/mountain-weather/place-snow';
import { buildMountains } from '@/lib/mountains';
import { loadPlacesDirectory } from '@/lib/weather-hub';
import { buildUnifiedPlaceDirectory, type PlaceKind, type UnifiedPlaceRow } from '@/lib/places-directory';
import { loadMountainGauges } from '@/lib/fishing/usgs';
import { plainWaterName } from '@/lib/fishing/readings';

export type PlaceBrowseTableRow = UnifiedPlaceRow & { sectionId: string };

const REGION_STATE: Record<string, string> = {
  Catskills: 'ny',
  Adirondacks: 'ny',
  Greens: 'vt',
  Whites: 'nh',
  Maine: 'me',
  'Rhode Island': 'ri',
  'New Jersey': 'nj',
  Pennsylvania: 'pa',
  Connecticut: 'ct',
  Massachusetts: 'ma',
};

/**
 * Mountains, freshwater gauges, and saltwater hubs for `/places`.
 */
export async function loadPlaceBrowseData() {
  const [states, alertsRead, snowRead, gaugeViews] = await Promise.all([
    loadPlacesDirectory(),
    readNwsAlertsActiveNe(),
    readNohrscStationSnowdepth(),
    loadMountainGauges().catch(() => []),
  ]);
  const snowRows = snowRead.status === 'ok' && snowRead.data ? snowRead.data : [];
  const alertFeatures = alertsRead.status === 'ok' && alertsRead.data ? alertsRead.data.mapGeoJson.features : [];
  const now = new Map(states.flatMap((st) => st.sections.flatMap((sec) => sec.places.map((p) => [p.href, p] as const))));
  const gaugeBySite = new Map(gaugeViews.map((g) => [g.site, g]));

  const mountainPart = buildMountains().map((m) => {
    const href = m.place ? placeHref(m.place.id) : `/peaks/${m.peaks[0].slug}`;
    const live = m.place ? now.get(href) : undefined;
    return {
      id: m.id,
      kind: 'mountain' as const,
      name: m.name,
      href,
      state: m.state ?? 'other',
      stateName: MOUNTAIN_STATES.find((s) => s.code === m.state)?.name ?? 'Other',
      sectionId: m.place?.sectionId ?? '',
      sectionTitle: m.sectionTitle ?? '',
      elevationFt: m.elevationFt,
      isBase: m.isBase,
      lat: m.lat,
      lng: m.lng,
      tempF: live?.tempF ?? null,
      wind: live?.wind ?? null,
      lists: m.peaks.map((peak) => peak.listShort),
      peakHref: m.peaks.length > 0 ? `/peaks/${m.peaks[0].slug}` : null,
      alert: m.place ? alertChipAt(alertFeatures, m.lat, m.lng) : null,
      snow: snowChipAt(snowRows, { lat: m.lat, lng: m.lng, elevationFt: m.elevationFt }),
      hasForecast: m.place != null,
    } satisfies PlaceBrowseTableRow;
  });

  const unified = buildUnifiedPlaceDirectory().filter((row) => row.kind !== 'mountain');
  const enriched: PlaceBrowseTableRow[] = unified.map((row) => {
    if (row.kind === 'freshwater') {
      const site = row.href.replace('/fishing/', '');
      const gauge = gaugeBySite.get(site);
      if (gauge) {
        const code = REGION_STATE[gauge.region] ?? row.state;
        return {
          ...row,
          name: plainWaterName(gauge.name),
          state: code,
          stateName: MOUNTAIN_STATES.find((s) => s.code === code)?.name ?? row.stateName,
          lat: gauge.lat ?? row.lat,
          lng: gauge.lon ?? row.lng,
        };
      }
    }
    return row;
  });

  const rows: PlaceBrowseTableRow[] = [...mountainPart, ...enriched];
  return { states, rows, alertFeatures, alertsOk: alertsRead.status === 'ok' && Boolean(alertsRead.data) };
}

export type { PlaceKind };