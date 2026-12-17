import { Card } from '@/components/hub/Card';
import {
  officialFreshwaterConsumptionLinks,
  officialFreshwaterRegLinks,
  stockingLinksForState,
} from '@/lib/fishing/freshwater-jurisdiction';
import { troutStreamStatus, TROUT_CHECKED, TROUT_SOURCE } from '@/lib/fishing/trout';
import { FishingProvenance } from '@/components/fishing/FishingProvenance';
import { curatedProvenance } from '@/lib/fishing/data-provenance';
import { freshwaterStateCode } from '@/lib/fishing/freshwater-states';
import type { GaugeView } from '@/lib/fishing/readings';
import { SkySection } from '@/components/mountain-weather/SkySection';
import type { PlaceSkyData } from '@/lib/mountain-weather/sky-types';

function LinkList({ links }: { links: { label: string; href: string }[] }) {
  if (links.length === 0) return null;
  return (
    <ul className="mt-3 space-y-2 text-sm">
      {links.map((link) => (
        <li key={link.href}>
          <a href={link.href} target="_blank" rel="noopener noreferrer" className="font-bold underline">
            {link.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function FreshwaterRulesSection({
  gauge,
  sky,
  now,
}: {
  gauge: GaugeView;
  sky: PlaceSkyData;
  now: number;
}) {
  const state = gauge.state ?? '';
  const isoDate = new Date(now).toISOString().slice(0, 10);
  const regs = officialFreshwaterRegLinks(state);
  const consumption = officialFreshwaterConsumptionLinks(state);
  const stocking = stockingLinksForState(state);
  const isNy = freshwaterStateCode(state) === 'ny';

  return (
    <div className="space-y-4">
      <Card title="Freshwater regulations">
        <LinkList links={regs} />
        {isNy ? (
          <div className="mt-4 space-y-1">
            <p className="text-sm font-bold">{troutStreamStatus(isoDate).title}</p>
            <p className="text-sm text-ink-2">{troutStreamStatus(isoDate).detail}</p>
            <FishingProvenance provenance={curatedProvenance('NYS DEC statewide trout regulations', TROUT_CHECKED)} />
            <p className="text-sm">
              <a href={TROUT_SOURCE} target="_blank" rel="noopener noreferrer" className="font-bold underline">
                Full regulations
              </a>
            </p>
          </div>
        ) : null}
      </Card>
      {consumption.length > 0 ? (
        <Card title="Fish consumption advisories">
          <LinkList links={consumption} />
        </Card>
      ) : null}
      {stocking.length > 0 ? (
        <Card title="Stocking">
          <LinkList links={stocking} />
        </Card>
      ) : null}
      <SunAndCoords id="sun-moon" sky={sky} gauge={gauge} />
    </div>
  );
}

function SunAndCoords({ id, sky, gauge }: { id: string; sky: PlaceSkyData; gauge: GaugeView }) {
  return (
    <>
      <div id={id}>
        <SkySection data={sky} />
      </div>
      <Card title="Location">
        <p className="text-sm">
          {gauge.lat != null && gauge.lon != null ? (
            <>
              {gauge.lat.toFixed(5)}°, {gauge.lon.toFixed(5)}°
            </>
          ) : (
            'Coordinates not returned by USGS.'
          )}
        </p>
        <p className="mt-3 text-sm">
          <a href={gauge.usgsHref} target="_blank" rel="noopener noreferrer" className="font-bold underline">
            USGS station {gauge.site}
          </a>
        </p>
      </Card>
    </>
  );
}