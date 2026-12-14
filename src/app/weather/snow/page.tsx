import { OFFICE_DROPDOWN_LABELS, type ErhWfo } from '@/lib/mountain-weather/official-maps/wfo';
import PageWrapper from '@/components/ui/PageWrapper';
import { SnowSectionNav } from '@/components/weather/SnowSectionNav';
import { PageHero } from '@/components/hub/PageHero';
import { Card } from '@/components/hub/Card';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { SnowSection } from '@/components/mountain-weather/SnowSection';
import { readSnowHub } from '@/lib/mountain-weather/read-place-snow';
import { nwsWinterPageUrl, wssiUrlForOffice } from '@/lib/mountain-weather/readers/wpc-pwpf-snow';
import type { PlaceSnowData } from '@/lib/mountain-weather/snow-types';

export const metadata = { title: 'Snow' };

export const dynamic = 'force-dynamic';

export default async function MountainSnowHubPage() {
  const hub = await readSnowHub();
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

  return (
    <PageWrapper>
      <PageHero eyebrow="Weather" title="Snow" subtitle="Regional snow maps and guidance, and the avalanche centers." />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <SnowSectionNav section="snow" />
        <Card padded={false}>
          <ListGroup bare>
            <ListRow href="/weather/snow/avalanche" title="Avalanche" subtitle="Avalanche center forecasts and avalanche weather" />
            <ListRow
              href="/weather/stations?kind=snow"
              title="Snow stations"
              subtitle="Every station that measures snow on the ground, with volunteer observers and the Mansfield stake"
            />
            <ListRow
              href="/weather/new-york/adirondack-high-peaks/mount-marcy?tab=now#snow"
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
      </div>
    </PageWrapper>
  );
}
