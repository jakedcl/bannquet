import Link from 'next/link';
import { DashPanel } from '@/components/home/DashPanel';
import { ConditionIcon } from '@/components/icons/ConditionIcon';
import type { MainMountainHeadline, WeekendRow } from '@/lib/home-weekend';

function WeekendRowItem({ row }: { row: WeekendRow }) {
  const [first] = row.days;
  return (
    <Link
      href={row.href}
      className="flex min-h-14 min-w-0 items-center gap-3 py-2 no-underline transition-colors hover:bg-on-dark/10 active:bg-on-dark/15"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-meta font-bold leading-snug text-on-dark [overflow-wrap:anywhere]">{row.title}</span>
        {row.alert ? (
          <span className="block text-caption font-bold text-yellow [overflow-wrap:anywhere]">
            {row.alert.event}{row.alert.more > 0 ? ` +${row.alert.more}` : ''}
          </span>
        ) : null}
        <span className="block text-caption text-on-dark/80 [overflow-wrap:anywhere]">
          {first ? (first.wind ? `Wind ${first.wind}` : first.phrase) : 'Forecast unavailable'}
        </span>
      </span>
      {row.days.map((day) => (
        <span key={day.day} className="w-16 shrink-0 text-right">
          <span className="caps block text-tag text-on-dark/70">{day.day}</span>
          <span className="flex items-center justify-end gap-1">
            <ConditionIcon text={day.phrase} className="h-5 w-5 text-on-dark" />
            <span className="text-heading font-bold leading-none tabular-nums text-yellow">{day.tempF}°</span>
          </span>
        </span>
      ))}
    </Link>
  );
}

/**
 * Home: the eight main mountains for the weekend. One plain sentence from real alerts on top, then each
 * mountain's NWS Saturday and Sunday daytime temperature, wind and alert chip.
 */
export function WeekendPanel({ headline, rows }: { headline: MainMountainHeadline; rows: WeekendRow[] }) {
  return (
    <DashPanel icon="mountain" label="This weekend · main mountains" href="/weather" ariaLabel="This weekend on the main mountains">
      <Link
        href="/weather/alerts"
        className="mx-3.5 flex min-h-11 items-center border-t border-on-dark/20 py-2 text-body font-bold leading-snug text-on-dark no-underline transition-colors hover:bg-on-dark/10 active:bg-on-dark/15"
      >
        <span className={headline.event ? 'text-yellow' : undefined}>{headline.text}</span>
      </Link>
      {rows.length === 0 ? (
        <p className="mx-3.5 border-t border-on-dark/20 py-3 text-caption font-bold text-on-dark/80">No forecasts to show.</p>
      ) : (
        <ul className="mx-3.5 divide-y divide-on-dark/20 border-t border-on-dark/20">
          {rows.map((row) => (
            <li key={row.href} className="min-w-0">
              <WeekendRowItem row={row} />
            </li>
          ))}
        </ul>
      )}
      <p className="px-3.5 pb-2.5 pt-1 text-caption text-on-dark/70">
        Daytime high forecasts and winds as the National Weather Service wrote them.
      </p>
    </DashPanel>
  );
}
