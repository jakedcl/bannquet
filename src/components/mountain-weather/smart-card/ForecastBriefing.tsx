import { SourceHeaderCredit } from '@/components/mountain-weather/kit';
import { ForecastWordsPanel } from '@/components/mountain-weather/smart-card/ForecastWordsPanel';
import { afdKeyMessagesBody, afdKeyMessagesDisplayLines } from '@/lib/mountain-weather/afd-key-messages';
import type { ForecastWords } from '@/lib/mountain-weather/forecast-words';
import { afdSourceDef, mountainWfoOrgLabel, type MountainWfo } from '@/lib/mountain-weather/nws-office';
import type { OfficeBulletinBundle } from '@/lib/mountain-weather/read-office-bulletins';

const OFFICE_CITY: Record<string, string> = { BTV: 'Burlington', ALY: 'Albany', GYX: 'Gray', CAR: 'Caribou', BOX: 'Boston', OKX: 'New York' };

/** Key messages and the mountain forecast in the forecasters' own words, above the chart. */
export function ForecastBriefing({ words, bulletins }: { words: ForecastWords; bulletins?: OfficeBulletinBundle | null }) {
  const afd = bulletins?.afd;
  const body = afd && afd.status !== 'error' ? afdKeyMessagesBody(afd.data) : null;
  const messages = body ? afdKeyMessagesDisplayLines(body) : [];
  const office = bulletins?.office as MountainWfo | undefined;
  const { mountain, periods, summitsAbove } = words;

  return (
    <ForecastWordsPanel
      messages={messages}
      messagesCredit={
        afd && office ? (
          <SourceHeaderCredit org={mountainWfoOrgLabel(office)} at={afd.issuedAt} href={afd.sourceUrl ?? afdSourceDef(office).url} />
        ) : null
      }
      title={mountain ? `${summitsAbove.length > 0 ? 'Mountain forecast nearby' : 'Mountain forecast'} · ${mountain.label}` : null}
      credit={
        mountain ? (
          <SourceHeaderCredit
            org={`National Weather Service ${OFFICE_CITY[mountain.office] ?? mountain.office}`}
            at={mountain.issuedAt}
            status={mountain.status}
            expectedEveryHours={12}
            href={mountain.sourceUrl}
          />
        ) : null
      }
      periods={periods}
      summitsAbove={summitsAbove}
    />
  );
}
