import { Card } from '@/components/hub/Card';
import { WinterStormImpactsMapCard } from '@/components/conditions/WinterStormImpactsMapCard';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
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
    <div className="space-y-4">
      <div className="mb-2 flex justify-end">
        <ViewOnMapLink mapId="weather" />
      </div>
      <Card padded={false}>
        <ListGroup bare>
          <ListRow
            href={conditionsTabHref('stations', { kind: 'snow' })}
            title="Snow stations"
            subtitle="Stations that measure snow on the ground"
          />
          <ListRow
            href={`${placeHref('mount-marcy')}?tab=now#snow`}
            title="Snow near a place"
            subtitle="Measured snow on each place's Now tab"
          />
        </ListGroup>
      </Card>
      <WinterStormImpactsMapCard />
      <SnowSection data={hubSnow} isHub />
      <section id="avalanche" className="scroll-mt-24 space-y-4">
        <h2 className="font-heading text-lg uppercase">Avalanche</h2>
        <AvalancheSection data={overview} showAvg={false} />
        <Card title="Avalanche weather guidance" padded={false}>
          <ListGroup bare>
            {points.map((p) => (
              <ListRow key={p.slug} href={`/weather/snow/avalanche/${p.slug}`} title={p.title} subtitle={`NWS ${p.office}`} />
            ))}
          </ListGroup>
        </Card>
      </section>
    </div>
  );
}