import Link from 'next/link';
import { Card } from '@/components/hub/Card';
import { GITHUB_PROVENANCE_DOC } from '@/lib/fishing/data-provenance';

/** What Fishing shows, where it comes from, and whether it is measured, predicted, calculated, or hand-checked. */
export function FishingSourcesPanel() {
  return (
    <>
      <Card>
        <p className="text-sm">
          This page summarizes how fishing numbers are produced. The full inventory (every label on hub, saltwater,
          freshwater, map, and shore pages) is maintained in the repo as{' '}
          <a href={GITHUB_PROVENANCE_DOC} target="_blank" rel="noopener noreferrer" className="font-bold underline">
            docs/fishing-data-provenance.md
          </a>
          .
        </p>
      </Card>
      <Card title="Kinds">
        <ul className="list-inside list-disc space-y-2 text-sm">
          <li><span className="font-bold">Measured</span> — sensor or gage reading with station id and timestamp (USGS, NOAA CO-OPS).</li>
          <li><span className="font-bold">Forecast</span> — official model output (NWS marine or point forecast, NOAA tide predictions).</li>
          <li><span className="font-bold">Calculated</span> — derived in Bannquet (flow trend, flow verdict vs median, solunar windows, tide curve interpolation).</li>
          <li><span className="font-bold">Estimated</span> — filled between sparse predictions (tide curve when only high/low times exist).</li>
          <li><span className="font-bold">Official schedule</span> — published stocking or regulation tables from state/open data.</li>
          <li><span className="font-bold">Curated</span> — rules hand-checked against agency sites, with the date last checked.</li>
          <li><span className="font-bold">Predicted</span> — NOAA tide predictions: astronomical, not weather.</li>
        </ul>
      </Card>
      <Card title="Not shown">
        <ul className="list-inside list-disc space-y-2 text-sm">
          <li>
            Harbor observed water level — only on NY/NJ Harbor PORTS stations (The Battery, Sandy Hook) with predicted
            tide at the same timestamp for comparison; other coast places still use tide predictions only.
          </li>
          <li>Wave height or period — not on fishing dashboards (marine NWS text may mention seas).</li>
          <li>Bite scores or fishing ratings — none; solunar is labeled for fun only.</li>
        </ul>
      </Card>
      <p className="text-sm">
        <Link href="/fishing/freshwater" className="font-bold underline">
          Back to Freshwater
        </Link>
      </p>
    </>
  );
}
