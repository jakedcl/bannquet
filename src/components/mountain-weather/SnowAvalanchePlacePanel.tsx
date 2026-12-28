import { SourceHeaderCredit } from '@/components/mountain-weather/kit';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import {
  avalancheBulletinIsLive,
  avalancheSnowProseSplit,
  isGeneralAvalancheInformation,
} from '@/lib/mountain-weather/avalanche-display';
import { writtenBeforeToday } from '@/lib/mountain-weather/snow-card';
import type { AvalancheCenterId, AvalancheProductBundle } from '@/lib/mountain-weather/avalanche-types';
import type { PlaceAvalancheData } from '@/lib/mountain-weather/read-place-avalanche';
import type { SourceResult } from '@/lib/mountain-weather/source-types';

const CENTER_NAME: Record<AvalancheCenterId, string> = {
  MWAC: 'Mount Washington Avalanche Center · Presidential Range',
  NYSAC: 'NY DEC Avalanche Forecast (DECAF)',
};

function CenterBulletin({ result }: { result: SourceResult<AvalancheProductBundle> }) {
  const data = result.data;
  if (!data) {
    return result.status === 'error' ? (
      <SourceErrorNote label="Avalanche forecast" href={result.sourceUrl ?? 'https://www.avalanche.org/'} />
    ) : null;
  }
  const { teaser, discussion } = avalancheSnowProseSplit(data);
  const live = avalancheBulletinIsLive(result.status, data);
  const writtenOn = writtenBeforeToday(data.publishedTime ?? result.issuedAt);
  return (
    <div className="space-y-1.5">
      {writtenOn && (teaser || discussion) ? <p className="text-ink-3">Written {writtenOn}, not today</p> : null}
      {teaser ? <p className="font-bold">{teaser}</p> : null}
      {discussion?.split(/\n\s*\n/).map((para, i) => (
        <p key={i} className="whitespace-pre-line">
          {para}
        </p>
      ))}
      {!live && !isGeneralAvalancheInformation(data) ? <p>{data.travelAdvice ?? 'No forecast issued right now.'}</p> : null}
      <SourceHeaderCredit
        org={CENTER_NAME[data.centerId]}
        at={data.publishedTime ?? result.issuedAt}
        status={result.status}
        href={data.link?.trim() || result.sourceUrl || null}
      />
    </div>
  );
}

/** Each avalanche center's bulletin in full, for the snow card's Avalanche tab. */
export function SnowAvalanchePlacePanel({ data }: { data: PlaceAvalancheData }) {
  return (
    <>
      {data.centers.map((result, idx) => (
        <CenterBulletin key={result.data?.centerId ?? idx} result={result} />
      ))}
    </>
  );
}
