import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import { Switcher } from '@/components/hub/Switcher';
import { MountainWeatherPlacesMap } from '@/components/mountain-weather/MountainWeatherPlacesMapLazy';
import { PlacesBrowser } from '@/components/weather/PlacesBrowser';
import { MOUNTAIN_STATES } from '@/lib/mountain-weather/places';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import type { PlaceBrowseRow } from '@/lib/mountain-weather/places-browser';
import { placesMapPins } from '@/lib/mountain-weather/places-map-pins';
import { alertChipAt } from '@/lib/mountain-weather/place-alerts';
import { readNwsAlertsActiveNe } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import { buildMountains } from '@/lib/mountains';
import { loadPlacesDirectory } from '@/lib/weather-hub';

export const metadata = { title: 'Places' };

export const dynamic = 'force-dynamic';

export default async function WeatherPlacesPage({ searchParams }: { searchParams: Promise<{ view?: string | string[] }> }) {
  const rawView = (await searchParams).view;
  const view = (Array.isArray(rawView) ? rawView[0] : rawView) === 'map' ? 'map' : 'list';
  const [states, alertsRead] = await Promise.all([loadPlacesDirectory(), readNwsAlertsActiveNe()]);
  const alertFeatures = alertsRead.status === 'ok' && alertsRead.data ? alertsRead.data.mapGeoJson.features : [];
  const now = new Map(states.flatMap((st) => st.sections.flatMap((sec) => sec.places.map((p) => [p.href, p] as const))));
  const rows: PlaceBrowseRow[] = buildMountains().map((m) => {
    const href = m.place ? mountainWeatherPath(m.place.state, m.place.sectionId, m.place.id) : `/peaks/${m.peaks[0].slug}`;
    const live = m.place ? now.get(href) : undefined;
    return {
      id: m.id,
      name: m.name,
      href,
      state: m.state ?? 'other',
      stateName: MOUNTAIN_STATES.find((s) => s.code === m.state)?.name ?? 'Other',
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
      hasForecast: m.place != null,
    };
  });

  return (
    <PageWrapper>
      <PageHero
        eyebrow="Weather"
        title="Places"
        subtitle={`${rows.filter((r) => !r.isBase).length} mountains. Pick a mountain for its forecast, what nearby stations are measuring, snow, and radar.`}
      />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <Switcher
          label="Places view"
          value={view}
          items={[
            { id: 'list', label: 'List', href: '/weather/places' },
            { id: 'map', label: 'Map', href: '/weather/places?view=map' },
          ]}
        />
        {view === 'map' ? (
          <MountainWeatherPlacesMap pins={placesMapPins(states)} />
        ) : (
          <PlacesBrowser rows={rows} states={MOUNTAIN_STATES.map((s) => ({ code: s.code, name: s.name }))} />
        )}
      </div>
    </PageWrapper>
  );
}