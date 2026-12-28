import { notFound } from 'next/navigation';
import { GaugeSpot } from '@/components/fishing/GaugeSpot';
import { FreshwaterRulesSection } from '@/components/fishing/FreshwaterRulesSection';
import { RiverGauges } from '@/components/fishing/RiverGauges';
import { Card } from '@/components/hub/Card';
import PageWrapper from '@/components/ui/PageWrapper';
import { Switcher } from '@/components/hub/Switcher';
import { HubPage } from '@/components/hub/Page';
import { PageMapPreview } from '@/components/map/PageMapPreview';
import { MapsSection } from '@/components/mountain-weather/MapsSection';
import { PlaceAirForecastTab } from '@/components/place/PlaceAirForecastTab';
import { PlaceSunBar } from '@/components/place/PlaceSunBar';
import { PlaceTabStream } from '@/components/place/PlaceTabStream';
import { easternMonthDay, loadDailyMedians } from '@/lib/fishing/daily-stats';
import { withVerdicts } from '@/lib/fishing/flow-verdict';
import { plainWaterName, type GaugeView } from '@/lib/fishing/readings';
import { riverPlaceForSite } from '@/lib/fishing/freshwater-place';
import { loadGaugeSite, loadMountainGauges } from '@/lib/fishing/usgs';
import { readNwsGridBaseline } from '@/lib/mountain-weather/readers/nws-grid-baseline';
import { readNwsOfficeAt } from '@/lib/mountain-weather/nws-point-meta';
import { readSkyAt } from '@/lib/mountain-weather/read-place-sky';
import { readPointMaps } from '@/lib/place/read-point-maps';
import { fishingPreviewPins } from '@/lib/maps/page-preview';
import { freshwaterStateCode } from '@/lib/fishing/freshwater-states';
import { readPointWebcams } from '@/lib/place/read-point-webcams';
import { PlaceWebcamsSection } from '@/components/mountain-weather/PlaceWebcamsSection';

export const dynamic = 'force-dynamic';
/** Sections stream in as sources answer; the project's 15 s default cut the page off mid-stream. */
export const maxDuration = 60;

const SITE = /^\d+$/;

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

async function shownGauge(site: string, now: number): Promise<GaugeView | null> {
  const gauge = await loadGaugeSite(site, now);
  if (!gauge) return null;
  try {
    const { month, day } = easternMonthDay(now);
    const medians = await loadDailyMedians([gauge.site], month, day);
    return withVerdicts([gauge], medians)[0] ?? gauge;
  } catch {
    console.error('Gauge median did not load', site);
    return gauge;
  }
}

export default async function FishingSpotPage({
  params,
  searchParams,
}: {
  params: Promise<{ site: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { site } = await params;
  if (!SITE.test(site)) notFound();
  const tab = tabOf((await searchParams).tab);
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const shown = await shownGauge(site, now);
  if (!shown) {
    return (
      <PageWrapper leaf="Gauge">
        <HubPage title="Gauge" eyebrow="Freshwater" width="3xl">
          <Card>
            <p className="text-sm font-bold">Data unavailable</p>
          </Card>
        </HubPage>
      </PageWrapper>
    );
  }

  const path = `/fishing/${site}`;
  const tabHref = (id: TabId) => (id === 'now' ? path : `${path}?tab=${id}`);
  const stateCode = freshwaterStateCode(shown.state)?.toUpperCase() ?? shown.state ?? '';
  const placeId = `gauge-${site}`;
  const river = riverPlaceForSite(site);
  const title = river?.lead === site ? river.name : plainWaterName(shown.name);

  return (
    <PageWrapper leaf={title}>
      <HubPage title={title} eyebrow={`Freshwater · ${stateCode}`} width="3xl">
        <div className="space-y-4">
          <Switcher
            label="Freshwater place"
            value={tab}
            items={TABS.map((t) => ({
              id: t.id,
              label: t.label,
              icon: t.icon,
              href: tabHref(t.id),
            }))}
          />
          {tab !== 'more' && shown.lat != null && shown.lon != null ? (
            <PlaceTabStream label="Sunrise and sunset" data={readSkyAt(shown.lat, shown.lon)}>
              {(skyData) => <PlaceSunBar sky={skyData} moreHref={`${tabHref('more')}#sun-moon`} />}
            </PlaceTabStream>
          ) : null}

          {tab === 'now' ? (
            <>
              <GaugeSpot gauge={shown} now={now} forecast={null} />
              {river ? (
                <PlaceTabStream label="River gauges" data={loadMountainGauges()}>
                  {(gauges) => <RiverGauges river={river} current={site} gauges={gauges} />}
                </PlaceTabStream>
              ) : null}
              {shown.lat != null && shown.lon != null ? (
                <PlaceTabStream
                  label="Webcams"
                  data={readPointWebcams(placeId, { lat: shown.lat, lng: shown.lon, isBase: true })}
                >
                  {(webcams) => <PlaceWebcamsSection webcams={webcams} />}
                </PlaceTabStream>
              ) : null}
            </>
          ) : null}

          {tab === 'forecast' && shown.lat != null && shown.lon != null ? (
            <PlaceTabStream
              label="Forecast"
              data={readNwsGridBaseline({ id: placeId, lat: shown.lat, lng: shown.lon })}
            >
              {(baseline) => <PlaceAirForecastTab baseline={baseline} office={null} placeElevationFt={null} />}
            </PlaceTabStream>
          ) : null}

          {tab === 'radar' && shown.lat != null && shown.lon != null ? (
            <PlaceTabStream
              label="Radar"
              data={readNwsOfficeAt(shown.lat, shown.lon).then((office) =>
                readPointMaps({
                  id: placeId,
                  label: plainWaterName(shown.name),
                  lat: shown.lat!,
                  lng: shown.lon!,
                  office,
                  state: stateCode.toLowerCase(),
                  href: path,
                }),
              )}
            >
              {(mapData) => (
                <MapsSection
                  data={mapData}
                  place={{ name: plainWaterName(shown.name), lat: shown.lat!, lng: shown.lon! }}
                />
              )}
            </PlaceTabStream>
          ) : null}

          {tab === 'more' && shown.lat != null && shown.lon != null ? (
            <PlaceTabStream label="Rules and info" data={readSkyAt(shown.lat, shown.lon)}>
              {(skyData) => <FreshwaterRulesSection gauge={shown} sky={skyData} now={now} />}
            </PlaceTabStream>
          ) : null}
        </div>
        {shown.lat != null && shown.lon != null ? (
          <PageMapPreview
            mapId="fishing"
            lat={shown.lat}
            lng={shown.lon}
            label={plainWaterName(shown.name)}
            pins={fishingPreviewPins(shown.lat, shown.lon)}
          />
        ) : null}
      </HubPage>
    </PageWrapper>
  );
}