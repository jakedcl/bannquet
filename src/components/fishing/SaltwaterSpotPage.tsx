import Link from 'next/link';
import { Card } from '@/components/hub/Card';
import { HubPage } from '@/components/hub/Page';
import { PageMapPreview } from '@/components/map/PageMapPreview';
import PageWrapper from '@/components/ui/PageWrapper';
import { Switcher } from '@/components/hub/Switcher';
import { SaltwaterConditions } from '@/components/fishing/SaltwaterConditions';
import { SaltwaterRules } from '@/components/fishing/SaltwaterRules';
import { ShoreMapFrame } from '@/components/fishing/ShoreMapFrame';
import { MapsSection } from '@/components/mountain-weather/MapsSection';
import { PlaceAirForecastTab } from '@/components/place/PlaceAirForecastTab';
import { PlaceSunBar } from '@/components/place/PlaceSunBar';
import { PlaceTabStream } from '@/components/place/PlaceTabStream';
import { SkySection } from '@/components/mountain-weather/SkySection';
import { addCalendarDays, easternDate } from '@/lib/fishing/clock';
import { loadHarborMet, loadHarborWaterLevel } from '@/lib/fishing/coops-ny-harbor-measured';
import { loadMarine, loadWater, loadWind } from '@/lib/fishing/marine';
import { type SaltwaterPlace } from '@/lib/fishing/saltwater-place';
import { stationFromParamCatalog } from '@/lib/fishing/saltwater-place.server';
import { readingWithinCutoff } from '@/lib/fishing/saltwater-tide-link';
import { nearestTideWithinCatalog } from '@/lib/fishing/saltwater-tide-link.server';
import { skyFor } from '@/lib/fishing/sky';
import { loadTides } from '@/lib/fishing/tides';
import { fishingPreviewPins } from '@/lib/maps/page-preview';
import { readNwsGridBaseline } from '@/lib/mountain-weather/readers/nws-grid-baseline';
import { readNwsOfficeAt } from '@/lib/mountain-weather/nws-point-meta';
import { readSkyAt } from '@/lib/mountain-weather/read-place-sky';
import { readPointMaps } from '@/lib/place/read-point-maps';
import { readPointWebcams } from '@/lib/place/read-point-webcams';
import { PlaceWebcamsSection } from '@/components/mountain-weather/PlaceWebcamsSection';

export type SaltwaterSpotInput = {
  /** Catalog place id for webcam linking (`sw-…`, GIS id, or shore id). */
  catalogPlaceId: string;
  name: string;
  kindLabel: string;
  stateLabel: string;
  lat: number;
  lon: number;
  detail: string | null;
  waterId: string | null;
  sourceName: string;
  sourceHref: string;
  path: string;
};

const TABS = [
  { id: 'now', label: 'Now', icon: 'thermometer' },
  { id: 'forecast', label: 'Forecast', icon: 'forecast' },
  { id: 'radar', label: 'Radar', icon: 'radar' },
  { id: 'more', label: 'Rules & Info', icon: 'more' },
] as const;

type TabId = (typeof TABS)[number]['id'];

function tabOf(value: string | string[] | undefined): TabId {
  const raw = Array.isArray(value) ? value[0] : value;
  return TABS.find((tab) => tab.id === raw)?.id ?? 'now';
}

export async function SaltwaterSpotPage({
  spot,
  searchParams,
  tideStation: tideStationOverride,
}: {
  spot: SaltwaterSpotInput;
  searchParams?: { tab?: string | string[] };
  /** When set (station pages), tides and sensors use this CO-OPS place instead of the nearest link. */
  tideStation?: SaltwaterPlace | null;
}) {
  const tab = tabOf(searchParams?.tab);
  const tabHref = (id: TabId) => (id === 'now' ? spot.path : `${spot.path}?tab=${id}`);
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const begin = easternDate(now);
  const end = addCalendarDays(begin, 3);
  const tideLink = tideStationOverride ? null : await nearestTideWithinCatalog(spot.lat, spot.lon);
  const tideStation = tideStationOverride ?? (tideLink ? await stationFromParamCatalog(tideLink.station) : null);
  const placeId = `salt-${spot.path.replace(/\//g, '-')}`;

  const needConditions = tab === 'now';
  const [tideResult, waterResult, windResult, marineResult, harborMetResult, harborWlResult] = needConditions
    ? await Promise.allSettled([
        tideStation ? loadTides(tideStation.id, begin, end) : Promise.resolve(null),
        loadWater(spot.lat, spot.lon),
        loadWind(spot.lat, spot.lon),
        loadMarine(spot.lat, spot.lon),
        loadHarborMet(spot.lat, spot.lon),
        loadHarborWaterLevel(spot.lat, spot.lon),
      ])
    : [];

  const settled = <T,>(result: PromiseSettledResult<T> | undefined, what: string): T | null => {
    if (!result) return null;
    if (result.status === 'fulfilled') return result.value;
    console.error(`${what} did not load`, spot.name);
    return null;
  };

  return (
    <PageWrapper leaf={spot.name}>
      <HubPage
        title={spot.name}
        eyebrow="Saltwater"
        subtitle={[spot.kindLabel, spot.stateLabel, spot.detail].filter(Boolean).join(' · ')}
        width="5xl"
      >
        <div className="space-y-4">
          <Switcher
            label="Saltwater place"
            value={tab}
            items={TABS.map((t) => ({
              id: t.id,
              label: t.label,
              icon: t.icon,
              href: tabHref(t.id),
            }))}
          />
          {tab !== 'more' ? (
            <PlaceTabStream label="Sunrise and sunset" data={readSkyAt(spot.lat, spot.lon)}>
              {(skyData) => <PlaceSunBar sky={skyData} moreHref={`${tabHref('more')}#sun-moon`} />}
            </PlaceTabStream>
          ) : null}

          {tab === 'now' ? (
            <>
              <SaltwaterConditions
                subject="spot"
                tideStation={tideStation}
                tideMiles={tideLink?.miles ?? null}
                tides={settled(tideResult, 'Tide predictions')}
                water={readingWithinCutoff(settled(waterResult, 'Water temperature'))}
                wind={readingWithinCutoff(settled(windResult, 'Wind'))}
                marine={settled(marineResult, 'Marine forecast')}
                sky={skyFor(spot.lat, spot.lon, now)}
                now={now}
                harborMet={settled(harborMetResult, 'Harbor met')}
                harborWaterLevel={settled(harborWlResult, 'Harbor water level')}
              />
              <PlaceTabStream
                label="Webcams"
                data={readPointWebcams(spot.catalogPlaceId, {
                  lat: spot.lat,
                  lng: spot.lon,
                  isBase: true,
                })}
              >
                {(webcams) => <PlaceWebcamsSection webcams={webcams} />}
              </PlaceTabStream>
            </>
          ) : null}

          {tab === 'forecast' ? (
            <PlaceTabStream
              label="Forecast"
              data={readNwsGridBaseline({ id: placeId, lat: spot.lat, lng: spot.lon })}
            >
              {(base) => <PlaceAirForecastTab baseline={base} office={null} />}
            </PlaceTabStream>
          ) : null}

          {tab === 'radar' ? (
            <PlaceTabStream
              label="Radar"
              data={readNwsOfficeAt(spot.lat, spot.lon).then((office) =>
                readPointMaps({
                  id: placeId,
                  label: spot.name,
                  lat: spot.lat,
                  lng: spot.lon,
                  office,
                  state: spot.stateLabel.toLowerCase(),
                  href: spot.path,
                }),
              )}
            >
              {(mapData) => (
                <MapsSection data={mapData} place={{ name: spot.name, lat: spot.lat, lng: spot.lon }} />
              )}
            </PlaceTabStream>
          ) : null}

          {tab === 'more' ? (
            <>
              <SaltwaterRules stateLabel={spot.stateLabel} waterId={spot.waterId} now={now} />
              <Card title="Access and location">
                <p className="text-sm text-ink-2">{spot.detail ?? '—'}</p>
                <div className="well mt-3 bg-white">
                  <ShoreMapFrame lat={spot.lat} lon={spot.lon} name={spot.name} />
                </div>
                <p className="mt-3 text-sm">
                  {spot.lat.toFixed(5)}°, {spot.lon.toFixed(5)}°
                </p>
                <p className="mt-3 text-sm">
                  <a href={spot.sourceHref} target="_blank" rel="noopener noreferrer" className="font-bold underline">
                    {spot.sourceName}
                  </a>
                </p>
                <p className="mt-2 text-sm">
                  <Link href="/fishing/saltwater" className="underline">
                    All saltwater fishing spots
                  </Link>
                </p>
              </Card>
              <PlaceTabStream label="Sun and moon" data={readSkyAt(spot.lat, spot.lon)}>
                {(skyData) => (
                  <div id="sun-moon">
                    <SkySection data={skyData} />
                  </div>
                )}
              </PlaceTabStream>
            </>
          ) : null}
        </div>
        <PageMapPreview
          mapId="fishing"
          lat={spot.lat}
          lng={spot.lon}
          label={spot.name}
          pins={fishingPreviewPins(spot.lat, spot.lon)}
        />
      </HubPage>
    </PageWrapper>
  );
}