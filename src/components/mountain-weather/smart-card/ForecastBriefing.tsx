import { SourceHeaderCredit } from '@/components/mountain-weather/kit';
import { CardBriefing, type CardBriefingTab } from '@/components/mountain-weather/smart-card/CardBriefing';
import { afdKeyMessagesBody, afdKeyMessagesDisplayLines } from '@/lib/mountain-weather/afd-key-messages';
import type { ForecastWords } from '@/lib/mountain-weather/forecast-words';
import { afdSourceDef, mountainWfoOrgLabel, type MountainWfo } from '@/lib/mountain-weather/nws-office';
import type { OfficeBulletinBundle } from '@/lib/mountain-weather/read-office-bulletins';

const OFFICE_CITY: Record<string, string> = { BTV: 'Burlington', ALY: 'Albany', GYX: 'Gray', CAR: 'Caribou', BOX: 'Boston', OKX: 'New York', PHI: 'Mount Holly' };

/** "Monday Night" -> "Mon night", so a week of tabs fits. */
function shortDay(name: string): string {
  return name.replace(/\b(Sun|Mon|Tue|Wed|Thu|Fri|Sat)[a-z]*day\b/, '$1').replace(/ Night$/, ' night');
}

/** The forecasters' own words, tucked into one line of the forecast header. */
export function ForecastBriefing({ words, bulletins }: { words: ForecastWords; bulletins?: OfficeBulletinBundle | null }) {
  const afd = bulletins?.afd;
  const body = afd && afd.status !== 'error' ? afdKeyMessagesBody(afd.data) : null;
  const messages = body ? afdKeyMessagesDisplayLines(body).map((line) => line.replace(/^\d+[.)]\s*/, '')) : [];
  const office = bulletins?.office as MountainWfo | undefined;
  const { mountain, periods } = words;

  const mountainCredit = mountain ? (
    <SourceHeaderCredit
      org={`${mountain.label} · National Weather Service ${OFFICE_CITY[mountain.office] ?? mountain.office}`}
      at={mountain.issuedAt}
      status={mountain.status}
      expectedEveryHours={12}
      href={mountain.sourceUrl}
    />
  ) : null;

  const tabs: CardBriefingTab[] = periods.map((p) => ({
    id: p.key,
    label: shortDay(p.name),
    body: (
      <>
        <p>{p.text}</p>
        {p.above ? (
          <p>
            <b>Up high:</b> {p.above}
          </p>
        ) : null}
      </>
    ),
    credit: p.above || !p.general ? mountainCredit : <p className="text-ink-3">General National Weather Service forecast for this spot</p>,
  }));
  if (messages.length > 0) {
    tabs.unshift({
      id: 'overview',
      label: 'Big picture',
      body: (
        <ul className={messages.length > 1 ? 'list-disc space-y-1 pl-4' : 'list-none'}>
          {messages.map((message, i) => (
            <li key={i}>{message}</li>
          ))}
        </ul>
      ),
      credit:
        afd && office ? (
          <SourceHeaderCredit org={mountainWfoOrgLabel(office)} at={afd.issuedAt} href={afd.sourceUrl ?? afdSourceDef(office).url} />
        ) : null,
    });
  }

  const teaser = messages[0] ?? (periods[0] ? `${periods[0].name}: ${periods[0].text}` : '');
  return <CardBriefing id="briefing" title="Forecaster’s briefing" teaser={teaser} tabs={tabs} />;
}
