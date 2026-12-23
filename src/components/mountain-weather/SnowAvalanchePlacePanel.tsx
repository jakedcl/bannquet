import { FlatCollapsible } from '@/components/mountain-weather/FlatCollapsible';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { AVALANCHE_MAP_LAYER_MWAC_DEF } from '@/lib/mountain-weather/readers/avalanche-map-layer-mwac';
import { AVALANCHE_MAP_LAYER_NYSAC_DEF } from '@/lib/mountain-weather/readers/avalanche-map-layer-nysac';
import type { AvalancheProductBundle } from '@/lib/mountain-weather/avalanche-types';
import type { PlaceAvalancheData } from '@/lib/mountain-weather/read-place-avalanche';
import {
  avalancheBulletinIsLive,
  avalancheForecastDiscussionText,
  isGeneralAvalancheInformation,
} from '@/lib/mountain-weather/avalanche-display';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';

const CENTER_DEF: Record<string, SourceDef> = {
  MWAC: AVALANCHE_MAP_LAYER_MWAC_DEF,
  NYSAC: AVALANCHE_MAP_LAYER_NYSAC_DEF,
};

function regionSubtitle(centerId: string, zoneName: string | null | undefined): string | undefined {
  if (centerId === 'MWAC') return 'MWAC · Presidential Range';
  if (centerId === 'NYSAC') return 'NY DEC Avalanche Forecast (DECAF)';
  if (zoneName) return `${centerId} · ${zoneName}`;
  return centerId;
}

function CenterRows({ result }: { result: SourceResult<AvalancheProductBundle> }) {
  const data = result.data;
  const centerId = data?.centerId ?? 'MWAC';
  const layerDef = CENTER_DEF[centerId] ?? CENTER_DEF.MWAC;
  const general = data ? isGeneralAvalancheInformation(data) : false;
  const live = data ? avalancheBulletinIsLive(result.status, data) : false;
  const forecastHref = data?.link?.trim() || result.sourceUrl || null;
  const discussion = data ? avalancheForecastDiscussionText(data) : null;

  if (result.status === 'error' && !data) {
    return (
      <div className="px-2.5 py-2 sm:px-3">
        <SourceErrorNote label="Avalanche forecast" href={result.sourceUrl ?? 'https://www.avalanche.org/'} />
      </div>
    );
  }

  if (!data) return null;

  return (
    <FlatCollapsible
      title="Forecast discussion"
      subtitle={regionSubtitle(centerId, data.zoneName)}
      defaultOpen={false}
    >
      {discussion ? (
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{discussion}</p>
      ) : null}
      {!live && !general ? (
        <p className={discussion ? 'mt-3 text-caption text-ink-2' : 'text-caption text-ink-2'}>
          {data.travelAdvice ?? 'No forecast issued right now.'}
        </p>
      ) : null}
      <div className={discussion || (!live && !general) ? 'mt-3' : undefined}>
        <SourceReceipt
          org={layerDef.org}
          product={general ? 'General avalanche information' : 'Avalanche forecast'}
          at={data.publishedTime ?? result.issuedAt}
          verb="issued"
          href={forecastHref}
          linkLabel="Center forecast page"
        />
      </div>
    </FlatCollapsible>
  );
}

/** Collapsed forecast-discussion rows and source credits for the unified place snow card. */
export function SnowAvalanchePlacePanel({ data }: { data: PlaceAvalancheData }) {
  return (
    <>
      {data.centers.map((result, idx) => (
        <CenterRows key={result.data?.centerId ?? idx} result={result} />
      ))}
    </>
  );
}