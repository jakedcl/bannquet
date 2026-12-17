import { alertChipAt } from '@/lib/mountain-weather/place-alerts';
import { readNwsAlertsActiveNe } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import { readNohrscStationSnowdepth } from '@/lib/mountain-weather/readers/nohrsc-station-snowdepth';
import { snowChipAt } from '@/lib/mountain-weather/place-snow';
import { loadPlacesDirectory } from '@/lib/weather-hub';
import { buildUnifiedPlaceDirectory, type PlaceKind, type UnifiedPlaceRow } from '@/lib/places-directory';
import { placeStateName, stateCodeForFishingRegion } from '@/lib/places-regions';
import { loadMountainGauges } from '@/lib/fishing/usgs';
import { plainWaterName } from '@/lib/fishing/readings';

export type PlaceBrowseTableRow = UnifiedPlaceRow & { sectionId: string };

/**
 * Curated mountains, freshwater gauges, and saltwater hubs for `/places`.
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

  const rows: PlaceBrowseTableRow[] = buildUnifiedPlaceDirectory().map((row) => {
    if (row.kind === 'mountain') {
      const live = now.get(row.href);
      return {
        ...row,
        tempF: live?.tempF ?? null,
        wind: live?.wind ?? null,
        alert: alertChipAt(alertFeatures, row.lat, row.lng),
        snow: snowChipAt(snowRows, { lat: row.lat, lng: row.lng, elevationFt: row.elevationFt }),
      };
    }
    if (row.kind === 'freshwater') {
      const site = row.href.replace('/fishing/', '');
      const gauge = gaugeBySite.get(site);
      if (gauge) {
        const code = stateCodeForFishingRegion(gauge.region);
        return {
          ...row,
          name: plainWaterName(gauge.name),
          state: code,
          stateName: placeStateName(code),
          lat: gauge.lat ?? row.lat,
          lng: gauge.lon ?? row.lng,
        };
      }
    }
    return row;
  });

  return { states, rows, alertFeatures, alertsOk: alertsRead.status === 'ok' && Boolean(alertsRead.data) };
}

export type { PlaceKind };