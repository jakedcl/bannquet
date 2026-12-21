import { Card } from '@/components/hub/Card';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { SectionHeader } from '@/components/hub/SectionHeader';
import { SnowSection } from '@/components/mountain-weather/SnowSection';
import { AvalancheSection } from '@/components/mountain-weather/AvalancheSection';
import { readSnowHub } from '@/lib/mountain-weather/read-place-snow';
import { readAvalancheHub } from '@/lib/mountain-weather/read-place-avalanche';
import { avalancheAvgPoints } from '@/lib/mountain-weather/avalanche-bindings';
import { placeHref } from '@/lib/mountain-weather/slugs';
import { nwsWinterPageUrl, wssiUrlForOffice } from '@/lib/mountain-weather/readers/wpc-pwpf-snow';
import type { PlaceSnowData } from '@/lib/mountain-weather/snow-types';
import { ViewOnMapLink } from '@/components/map/ViewOnMapLink';
import { conditionsTabHref } from '@/lib/conditions/hub-paths';

export async function SnowTabPanel() {
  const [hub, avalancheHub] = await Promise.all([readSnowHub(), readAvalancheHub()]);
  const hubSnow: PlaceSnowData = {
    office: 'BTV',
    wpcImages: hub.wpc.data ?? [],
    nerfcImages: hub.nerfc.data ?? [],
    nohrscImages: hub.nohrscImgs.data ?? [],
    winterPageUrl: nwsWinterPageUrl('BTV'),
    wssiUrl: wssiUrlForOffice('BTV'),
    measured: [],
    onTheGround: [],
    stakes: [],
    nohrscTableUrl: null,
    nohrscTableIssuedAt: null,
    eventTotalSnow: null,
    officialForecastMaps: hub.officialForecastMaps,
    pns: null,
    lsrSnow: [],
  };

  const overview: Parameters<typeof AvalancheSection>[0]['data'] = {
    binding: { centers: ['MWAC', 'NYSAC'], bindReason: '' },
    centers: [avalancheHub.mwac, avalancheHub.nysac],
    avg: null,
  };

  const points = avalancheAvgPoints();

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <ViewOnMapLink mapId="weather" />
      </div>
      <section id="avalanche-overview" className="scroll-mt-24 space-y-4">
        <SectionHeader
          title="Region-wide avalanche overview"
          subtitle="Live bulletins from the Mount Washington and New York avalanche centers"
        />
        <AvalancheSection data={overview} showAvg={false} showHeading={false} hubOverview />
      </section>

      <Card title="Avalanche weather guidance" padded={false}>
        <ListGroup bare>
          {points.map((p) => {
            const href = p.examplePlaceId
              ? `${placeHref(p.examplePlaceId)}?tab=forecast#avalanche-weather-guidance`
              : `/weather/snow/avalanche/${p.slug}`;
            return (
              <ListRow
                key={p.slug}
                href={href}
                title={p.title}
                subtitle={
                  p.examplePlaceId
                    ? `NWS ${p.office} · hour-by-hour on the place Forecast tab`
                    : `NWS ${p.office} · dedicated AVG page`
                }
              />
            );
          })}
        </ListGroup>
      </Card>

      <Card padded={false}>
        <ListGroup bare>
          <ListRow
            href={conditionsTabHref('stations', { kind: 'snow' })}
            title="Snow stations"
            subtitle="Stations that measure snow on the ground"
          />
        </ListGroup>
      </Card>

      <SnowSection data={hubSnow} isHub />
    </div>
  );
}