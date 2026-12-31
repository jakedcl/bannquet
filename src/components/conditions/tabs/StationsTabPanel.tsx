import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { DirectoryAsyncFallback } from '@/components/hub/DirectoryAsync';
import { RiverStationsPanel } from '@/components/weather/stations/RiverStationsPanel';
import { StationsBrowseShell } from '@/components/weather/stations/StationsBrowseShell';
import { StationsMapPanel } from '@/components/weather/stations/StationsMapPanel';
import { TideStationsPanel } from '@/components/weather/stations/TideStationsPanel';
import { WeatherStationsPanel } from '@/components/weather/stations/WeatherStationsPanel';
import { Switcher } from '@/components/hub/Switcher';
import { parseStationsDisplayMode } from '@/lib/mountain-weather/stations-display';
import { parseStationsView, type StationsView } from '@/lib/mountain-weather/water-stations';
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
  return <WeatherStationsPanel initialKind={rawKind === 'snow' ? 'Snow' : undefined} />;
}
