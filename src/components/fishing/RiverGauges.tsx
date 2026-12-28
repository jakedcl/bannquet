import Link from 'next/link';
import { Card } from '@/components/hub/Card';
import { freshwaterPlaceDisplayName, type RiverPlace } from '@/lib/fishing/freshwater-place';
import type { GaugeView } from '@/lib/fishing/readings';

function reading(gauge: GaugeView | undefined): string {
  if (!gauge) return 'Data unavailable';
  const parts = [
    gauge.flowState === 'value' && gauge.flow ? `${gauge.flow} cfs` : null,
    gauge.tempState === 'value' ? gauge.temp : null,
    gauge.flowState !== 'value' && gauge.heightState === 'value' ? gauge.height : null,
  ].filter(Boolean);
  return parts.join(' · ') || 'No current reading';
}

/** Every gauge on one river, upstream first, so a river is one place with its reaches inside. */
export function RiverGauges({
  river,
  current,
  gauges,
}: {
  river: RiverPlace;
  current: string;
  gauges: GaugeView[];
}) {
  const bySite = new Map(gauges.map((gauge) => [gauge.site, gauge]));
  return (
    <Card title={`${river.name} gauges`}>
      <ul className="divide-y divide-hairline">
        {river.sites.map((site) => (
          <li key={site}>
            <Link
              href={`/fishing/${site}`}
              aria-current={site === current ? 'page' : undefined}
              className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 py-2 text-sm"
            >
              <span className={site === current ? 'font-bold' : 'underline'}>{freshwaterPlaceDisplayName(site)}</span>
              <span>{reading(bySite.get(site))}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-caption text-ink-2">Listed upstream to downstream. Readings from USGS.</p>
    </Card>
  );
}
