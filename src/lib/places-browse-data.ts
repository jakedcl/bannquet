import { MOUNTAIN_STATES } from '@/lib/mountain-weather/places';
import { placeHref } from '@/lib/mountain-weather/slugs';
import type { PlaceBrowseRow } from '@/lib/mountain-weather/places-browser';

export type PlaceBrowseTableRow = PlaceBrowseRow & { sectionId: string };
import { alertChipAt } from '@/lib/mountain-weather/place-alerts';
import { readNwsAlertsActiveNe } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import { readNohrscStationSnowdepth } from '@/lib/mountain-weather/readers/nohrsc-station-snowdepth';
import { snowChipAt } from '@/lib/mountain-weather/place-snow';
import { buildMountains } from '@/lib/mountains';
import { loadPlacesDirectory } from '@/lib/weather-hub';

/**
 * Everything the Mountains list needs, for `/weather` and `/weather/places`: one row per mountain with the grid
 * "now" temperature and wind and the strongest active NWS alert over it. Both reads are cached upstream.
 */
export async function loadPlaceBrowseData() {
  const [states, alertsRead, snowRead] = await Promise.all([loadPlacesDirectory(), readNwsAlertsActiveNe(), readNohrscStationSnowdepth()]);
  const snowRows = snowRead.status === 'ok' && snowRead.data ? snowRead.data : [];
  const alertFeatures = alertsRead.status === 'ok' && alertsRead.data ? alertsRead.data.mapGeoJson.features : [];
  const now = new Map(states.flatMap((st) => st.sections.flatMap((sec) => sec.places.map((p) => [p.href, p] as const))));
  const rows: PlaceBrowseTableRow[] = buildMountains().map((m) => {
    const href = m.place ? placeHref(m.place.id) : `/peaks/${m.peaks[0].slug}`;
    const live = m.place ? now.get(href) : undefined;
    return {
      id: m.id,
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
    };
  });
  return { states, rows, alertFeatures, alertsOk: alertsRead.status === 'ok' && Boolean(alertsRead.data) };
}
