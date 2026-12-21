import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { ForecastCollapsibleSection } from '@/components/mountain-weather/ForecastPanel';
import type { ForecastPanelMeta } from '@/lib/mountain-weather/forecast-panel';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import type { MansfieldPackData } from '@/lib/mountain-weather/read-mansfield-pack';
import { mansfieldPackSourceDefs } from '@/lib/mountain-weather/read-mansfield-pack';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import type { MmnDepthPoint } from '@/lib/mountain-weather/mansfield-types';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import type { SourceDef } from '@/lib/mountain-weather/source-types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

function formatEt(value: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-US', {
    timeZone: 'America/New_York',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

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

function PackBlock<T>({
  title,
  subtitleName,
  def,
  result,
  forecastMeta,
  children,
}: {
  title: string;
  /** Official product name, shown under the plain title. */
  subtitleName?: string;
  def: SourceDef;
  result: SourceResult<T>;
  /** When set, use the standard forecast panel header (Prediction tag and issuance line). */
  forecastMeta?: Omit<ForecastPanelMeta, 'org' | 'issuedAt'>;
  children: React.ReactNode;
}) {
  const stale = result.status === 'stale' ? ' · stale' : '';
  const seasonal = result.status === 'seasonal-off';
  const body = (
    <>
      <div className="space-y-2 text-sm">{children}</div>
      <Footer def={def} product={subtitleName} issuedAt={result.issuedAt} status={result.status} sourceUrl={result.sourceUrl} />
    </>
  );

  if (forecastMeta) {
    const meta: ForecastPanelMeta = {
      ...forecastMeta,
      org: def.org,
      issuedAt: result.issuedAt,
    };
    if (result.status === 'error' || !result.data) {
      return (
        <ForecastCollapsibleSection title={title} meta={meta} subtitleExtra="unavailable">
          <SourceErrorNote label={title} href={result.sourceUrl ?? def.url} />
          <Footer def={def} product={subtitleName} issuedAt={result.issuedAt} status={result.status} sourceUrl={result.sourceUrl} />
        </ForecastCollapsibleSection>
      );
    }
    return (
      <ForecastCollapsibleSection title={title} meta={{ ...meta, detail: [forecastMeta.detail, seasonal ? 'off season' : null].filter(Boolean).join(' · ') || forecastMeta.detail }} defaultOpen={!seasonal}>
        {body}
      </ForecastCollapsibleSection>
    );
  }

  if (result.status === 'error' || !result.data) {
    return (
      <CollapsibleSection title={title} subtitle={`${subtitleName ? `${subtitleName} · ` : ''}${def.org} (unavailable)${stale}`}>
        <SourceErrorNote label={title} href={result.sourceUrl ?? def.url} />
        <Footer def={def} product={subtitleName} issuedAt={result.issuedAt} status={result.status} sourceUrl={result.sourceUrl} />
      </CollapsibleSection>
    );
  }

  return (
    <CollapsibleSection
      title={title}
      subtitle={`${subtitleName ? `${subtitleName} · ` : ''}${def.org}${seasonal ? ' · off season' : ''}${stale}`}
      defaultOpen={!seasonal}
    >
      {body}
    </CollapsibleSection>
  );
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

/** Mount Mansfield forecast-only products: elevation profile (Forecast tab) and snow depth climatology (Snow tab). Live stake and summit readings are stations MANSFIELD-HYD and MMNV1. */
export function MansfieldPackSection({ pack, part }: { pack: MansfieldPackData | null; part?: 'forecast' | 'snow' }) {
  if (!pack) return null;
  const show = {
    forecast: !part || part === 'forecast',
    snow: !part || part === 'snow',
  };

  const defs = Object.fromEntries(mansfieldPackSourceDefs().map((s) => [s.key, s.def])) as Record<
    keyof MansfieldPackData,
    SourceDef
  >;

  return (
  <>
      {show.forecast ? (
      <PackBlock
        title="Elevation profile"
        subtitleName="Mount Mansfield elevation profile"
        def={defs.profile}
        result={pack.profile}
        forecastMeta={{
          product: 'Mount Mansfield elevation profile',
          description: 'Temperature and wind by elevation, derived from the Mountain Point Forecast',
          verb: 'issued',
        }}
      >
        {pack.profile.data ? (
          <>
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
                  {pack.profile.data.stations.map((row) => (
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
                <span className="font-bold">Lapse:</span> {pack.profile.data.lapse ?? '—'}
              </li>
              <li>
                <span className="font-bold">Shear:</span> {pack.profile.data.shear ?? '—'}
              </li>
              <li>
                <span className="font-bold">Froude:</span> {pack.profile.data.froude ?? '—'}
              </li>
              <li>
                <span className="font-bold">LCL (ft):</span> {pack.profile.data.lclFt ?? '—'}
              </li>
            </ul>
          </>
        ) : null}
      </PackBlock>
      ) : null}

      {show.snow ? (
      <PackBlock title="Snow depth climatology (in)" subtitleName="Mount Mansfield snow depth record" def={defs.climatology} result={pack.climatology}>
        {pack.climatology.data ? (
          <div className="max-h-96 overflow-auto">
            <table className="min-w-full border border-hairline text-[11px]">
              <thead className="sticky top-0 bg-white/90">
                <tr>
                  <th className="px-2 py-1 text-left">Date</th>
                  <th className="px-2 py-1 text-right">Avg</th>
                  <th className="px-2 py-1 text-right">Max</th>
                  <th className="px-2 py-1 text-right">Min</th>
                </tr>
              </thead>
              <tbody>
                {mergeClimatology(pack.climatology).map((row) => (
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
        ) : null}
      </PackBlock>
      ) : null}
    </>
  );
}
