import { FlatCollapsible } from '@/components/mountain-weather/FlatCollapsible';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { avalancheProductSourceDef } from '@/lib/mountain-weather/readers/avalanche-product';
import { AVALANCHE_MAP_LAYER_MWAC_DEF } from '@/lib/mountain-weather/readers/avalanche-map-layer-mwac';
import { AVALANCHE_MAP_LAYER_NYSAC_DEF } from '@/lib/mountain-weather/readers/avalanche-map-layer-nysac';
import type { AvalancheProductBundle } from '@/lib/mountain-weather/avalanche-types';
import type { PlaceAvalancheData } from '@/lib/mountain-weather/read-place-avalanche';
import {
  avalancheBulletinIsLive,
  avalancheCenterHeadline,
  isGeneralAvalancheInformation,
} from '@/lib/mountain-weather/avalanche-display';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';
import { DANGER_COLORS } from '@/components/mountain-weather/kit';

const CENTER_DEF: Record<string, SourceDef> = {
  MWAC: AVALANCHE_MAP_LAYER_MWAC_DEF,
  NYSAC: AVALANCHE_MAP_LAYER_NYSAC_DEF,
};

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

function CenterFlat({
  result,
  regionLabel,
}: {
  result: SourceResult<AvalancheProductBundle>;
  regionLabel: string;
}) {
  const data = result.data;
  const centerId = data?.centerId ?? 'MWAC';
  const layerDef = CENTER_DEF[centerId] ?? CENTER_DEF.MWAC;
  const productDef = data ? avalancheProductSourceDef(data.mapLayer) : layerDef;
  const headline = avalancheCenterHeadline(result.status, data);
  const general = data ? isGeneralAvalancheInformation(data) : false;
  const live = data ? avalancheBulletinIsLive(result.status, data) : false;
  const dangerLevel = data?.dangerLevel;

  return (
    <section className="border-t border-hairline px-2.5 py-2.5 sm:px-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">{regionLabel}</h3>
        {dangerLevel != null && dangerLevel >= 1 && dangerLevel <= 5 ? (
          <span className="inline-flex items-center gap-1.5 text-sm font-bold">
            <span
              className="h-2 w-2 shrink-0 rounded-full border border-ink/20"
              style={{ backgroundColor: DANGER_COLORS[dangerLevel] }}
              aria-hidden
            />
            {headline}
          </span>
        ) : (
          <span className="text-sm font-bold text-ink-2">{headline}</span>
        )}
      </div>
      {result.status === 'error' && !data ? (
        <SourceErrorNote label="Avalanche forecast" href={result.sourceUrl ?? 'https://www.avalanche.org/'} />
      ) : data ? (
        <div className="mt-2 space-y-2 text-sm">
          {data.bottomLine ? (
            <p className="whitespace-pre-wrap leading-relaxed">
              <span className="font-bold">Bottom line:</span> {data.bottomLine}
            </p>
          ) : null}
          {data.hazardDiscussion ? (
            <FlatCollapsible title="Forecast discussion" subtitle="Forecaster discussion" defaultOpen={false}>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{data.hazardDiscussion}</p>
            </FlatCollapsible>
          ) : null}
          {general ? (
            <p className="text-caption text-ink-2">General avalanche information (no danger rating).</p>
          ) : null}
          {!live && !general ? (
            <p className="text-caption text-ink-2">{data.travelAdvice ?? 'No forecast issued right now.'}</p>
          ) : null}
          {data.link ? (
            <p className="text-caption">
              <a href={data.link.trim()} className="font-bold underline" target="_blank" rel="noopener noreferrer">
                Center forecast page ›
              </a>
            </p>
          ) : null}
        </div>
      ) : null}
      <SourceReceipt
        org={layerDef.org}
        product="Avalanche forecast"
        at={data?.publishedTime ?? result.issuedAt}
        verb="issued"
        href={result.sourceUrl}
        extra={data?.publishedTime ? <span className="text-ink-2">issued {formatEt(data.publishedTime)} ET</span> : null}
      />
    </section>
  );
}

export function SnowAvalanchePlacePanel({ data }: { data: PlaceAvalancheData }) {
  const regionTitle = (centerId: string, zoneName: string | null | undefined) => {
    if (centerId === 'MWAC') return 'MWAC · Presidential Range';
    if (centerId === 'NYSAC') return 'NY DEC Avalanche Forecast (DECAF)';
    return zoneName ? `${centerId} · ${zoneName}` : centerId;
  };
  return (
    <>
      {data.centers.map((result, idx) => (
        <CenterFlat
          key={result.data?.centerId ?? idx}
          result={result}
          regionLabel={regionTitle(result.data?.centerId ?? '', result.data?.zoneName)}
        />
      ))}
    </>
  );
}