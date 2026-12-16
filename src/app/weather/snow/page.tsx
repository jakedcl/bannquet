import { OFFICE_DROPDOWN_LABELS, type ErhWfo } from '@/lib/mountain-weather/official-maps/wfo';
import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import { Card } from '@/components/hub/Card';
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

export const metadata = { title: 'Snow' };

export const dynamic = 'force-dynamic';

export default async function MountainSnowHubPage() {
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
    binding: {
      centers: ['MWAC', 'NYSAC'],
      bindReason: '',
    },
    centers: [avalancheHub.mwac, avalancheHub.nysac],
    avg: null,
  };

  const points = avalancheAvgPoints();

  return (
    <PageWrapper>
      <PageHero
        eyebrow="Weather"
        title="Snow"
        subtitle="Regional snow maps and guidance, snow stations, and avalanche center forecasts."
        trailing={<ViewOnMapLink mapId="weather" />}
      />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <Card padded={false}>
          <ListGroup bare>
            <ListRow
              href="/weather/stations?kind=snow"
              title="Snow stations"
              subtitle="Every station that measures snow on the ground, with volunteer observers and the Mansfield stake"
            />
            <ListRow
              href={`${placeHref('mount-marcy')}?tab=now#snow`}
              title="Snow near a place"
              subtitle="Measured snow and storm reports are on each place's Now tab, for example Mount Marcy"
            />
          </ListGroup>
        </Card>
        <Card title="Winter storm pages" padded={false}>
          <ul className="ui-list">
            {hub.winterLinks.map((row) => (
              <li key={row.office} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3.5 py-2.5 text-meta">
                <span className="min-w-28 font-bold">{OFFICE_DROPDOWN_LABELS[row.office as ErhWfo] ?? row.office}</span>
                <a href={row.wssiUrl} className="font-bold underline" target="_blank" rel="noopener noreferrer">
                  Winter storm impact map
                </a>
                <a href={row.winterPageUrl} className="font-bold underline" target="_blank" rel="noopener noreferrer">
                  Winter weather page (NWS)
                </a>
              </li>
            ))}
          </ul>
        </Card>
        <SnowSection data={hubSnow} isHub />
        <section id="avalanche" className="scroll-mt-24 space-y-4">
          <h2 className="font-heading text-lg uppercase">Avalanche</h2>
          <p className="text-meta text-ink-2">
            Official forecasts from the Mount Washington and Adirondack avalanche centers. Check issued and expiration times.
            No forecast during the off-season does not mean low danger. NWS avalanche weather guidance below describes
            weather, not avalanche danger.
          </p>
          <AvalancheSection data={overview} showAvg={false} />
          <Card title="Avalanche weather guidance" padded={false}>
            <p className="border-b border-hairline bg-surface-cream px-3.5 py-2 text-caption text-ink-2">
              NWS weather guidance for {points.length} mountain areas. This is separate from the avalanche center&apos;s danger
              forecast.
            </p>
            <ListGroup bare>
              {points.map((p) => (
                <ListRow key={p.slug} href={`/weather/snow/avalanche/${p.slug}`} title={p.title} subtitle={`NWS ${p.office}`} />
              ))}
            </ListGroup>
          </Card>
        </section>
      </div>
    </PageWrapper>
  );
}