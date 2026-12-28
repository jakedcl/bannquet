import type { ReactNode } from 'react';
import { calendarDayEt } from '@/lib/mountain-weather/forecast-matrix';
import type { MansfieldPackData } from '@/lib/mountain-weather/read-mansfield-pack';
import { mansfieldPackSourceDefs } from '@/lib/mountain-weather/read-mansfield-pack';
import { SourceHeaderCredit, SourceReceipt } from '@/components/mountain-weather/kit';
import type { MmnDepthPoint } from '@/lib/mountain-weather/mansfield-types';
import type { SourceDef } from '@/lib/mountain-weather/source-types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

function Footer({
  def,
  product,
  issuedAt,
  status,
  sourceUrl,
}: {
  def: SourceDef;
  product?: string;
  issuedAt: string | null;
  status: string;
  sourceUrl: string;
}) {
  return (
    <SourceReceipt
      org={def.org}
      product={product}
      at={issuedAt}
      verb={def.kind === 'measured' ? 'observed' : 'issued'}
      status={status}
      expectedEveryHours={def.expectedEveryHours}
      href={sourceUrl}
    />
  );
}

function depthKey(p: MmnDepthPoint): string {
  return `${p.monthIndex}-${p.day}`;
}

function mergeClimatology(pack: MansfieldPackData['climatology']) {
  if (!pack.data) return [];
  const map = new Map<string, { monthIndex: number; day: number; avg: number | null; max: number | null; min: number | null }>();
  for (const row of pack.data.avg) {
    map.set(depthKey(row), { monthIndex: row.monthIndex, day: row.day, avg: row.depthIn, max: null, min: null });
  }
  for (const row of pack.data.max) {
    const e = map.get(depthKey(row)) ?? { monthIndex: row.monthIndex, day: row.day, avg: null, max: null, min: null };
    e.max = row.depthIn;
    map.set(depthKey(row), e);
  }
  for (const row of pack.data.min) {
    const e = map.get(depthKey(row)) ?? { monthIndex: row.monthIndex, day: row.day, avg: null, max: null, min: null };
    e.min = row.depthIn;
    map.set(depthKey(row), e);
  }
  return [...map.values()].sort((a, b) => a.monthIndex - b.monthIndex || a.day - b.day);
}

/** Elevation profile table only — for compact forecast-dashboard drawers. */
export function MansfieldElevationProfileContent({ pack }: { pack: MansfieldPackData | null }) {
  if (!pack) return null;
  const result = pack.profile;
  if (result.status === 'error' || !result.data) return null;
  const def = mansfieldPackSourceDefs().find((s) => s.key === 'profile')?.def;
  if (!def) return null;

  return (
    <div className="space-y-2 text-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full border border-hairline text-xs">
          <thead className="bg-surface">
            <tr className="text-left">
              <th className="px-2 py-1">Site</th>
              <th className="px-2 py-1">Elev (ft)</th>
              <th className="px-2 py-1">Temp</th>
              <th className="px-2 py-1">Wind dir</th>
              <th className="px-2 py-1">Wind</th>
              <th className="px-2 py-1">Gust</th>
            </tr>
          </thead>
          <tbody>
            {result.data.stations.map((row) => (
              <tr key={row.id} className="border-t border-hairline">
                <td className="px-2 py-1 font-bold">{row.id}</td>
                <td className="px-2 py-1">{row.elevationFt ?? '—'}</td>
                <td className="px-2 py-1">{row.temperature ?? '—'}</td>
                <td className="px-2 py-1">{row.windDir ?? '—'}</td>
                <td className="px-2 py-1">{row.wind ?? '—'}</td>
                <td className="px-2 py-1">{row.gust ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="text-xs">
        <li>
          <span className="font-bold">Lapse:</span> {result.data.lapse ?? '—'}
        </li>
        <li>
          <span className="font-bold">Shear:</span> {result.data.shear ?? '—'}
        </li>
        <li>
          <span className="font-bold">Froude:</span> {result.data.froude ?? '—'}
        </li>
        <li>
          <span className="font-bold">LCL (ft):</span> {result.data.lclFt ?? '—'}
        </li>
      </ul>
      <Footer
        def={def}
        product="Mount Mansfield elevation profile"
        issuedAt={result.issuedAt}
        status={result.status}
        sourceUrl={result.sourceUrl}
      />
    </div>
  );
}

/** What the summit stake usually reads today, with the whole record behind one more tap. */
export function mansfieldSnowpackContent(pack: MansfieldPackData | null): ReactNode {
  const rows = pack ? mergeClimatology(pack.climatology) : [];
  const def = mansfieldPackSourceDefs().find((s) => s.key === 'climatology')?.def;
  if (!pack || rows.length === 0 || !def) return null;
  const [, month, day] = calendarDayEt(new Date().toISOString()).split('-').map(Number);
  const today = rows.find((r) => r.monthIndex === month - 1 && r.day === day);
  return (
    <div className="space-y-1.5">
      {today && today.avg !== null ? (
        <p>
          The summit stake averages <b>{today.avg} in</b> on {MONTHS[month - 1]} {day}.
          {today.max !== null && today.min !== null ? ` The most on record is ${today.max} in, the least ${today.min} in.` : ''}
        </p>
      ) : null}
      <details>
        <summary className="cursor-pointer py-1 font-bold text-ink-2">Every day of the year</summary>
        <div className="max-h-96 max-w-md overflow-auto">
          <table className="w-full">
            <thead className="sticky top-0 bg-surface">
              <tr>
                <th className="px-2 py-1 text-left">Date</th>
                <th className="px-2 py-1 text-right">Average in</th>
                <th className="px-2 py-1 text-right">Most</th>
                <th className="px-2 py-1 text-right">Least</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={`${row.monthIndex}-${row.day}`} className="border-t border-hairline">
                  <td className="px-2 py-0.5">
                    {MONTHS[row.monthIndex] ?? row.monthIndex} {row.day}
                  </td>
                  <td className="px-2 py-0.5 text-right">{row.avg ?? '—'}</td>
                  <td className="px-2 py-0.5 text-right">{row.max ?? '—'}</td>
                  <td className="px-2 py-0.5 text-right">{row.min ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <SourceHeaderCredit org={`Mount Mansfield snow depth record · ${def.org}`} href={pack.climatology.sourceUrl ?? def.url} />
    </div>
  );
}
