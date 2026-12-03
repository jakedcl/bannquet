import Link from 'next/link';
import { DASH_CELL, DashCellTop, DashExtras, DashGrid, DashName, DashNumber, DashPanel, dashCellEdge } from '@/components/home/DashPanel';
import { formatEasternTime } from '@/lib/fishing/clock';
import type { SummitForecast } from '@/lib/mountain-weather/summit-forecast';

function issuedText(iso: string | null): string | null {
  if (!iso) return null;
  const time = Date.parse(iso);
  return Number.isFinite(time) ? `issued ${formatEasternTime(time)}` : null;
}

function SummitCell({ row, index }: { row: SummitForecast; index: number }) {
  const lead = row.high ?? row.low;
  const side = row.high != null ? (row.low != null ? `Low ${row.low}°` : null) : row.low != null ? 'Low' : null;
  const meta = ['NWS forecast', issuedText(row.issuedAt)].filter(Boolean).join(' · ');
  const extras: React.ReactNode[] = [
    row.phrase,
    row.wind ? `Wind ${row.wind}` : null,
    row.alert ? <b className="text-yellow">{row.alert}</b> : null,
  ].filter(Boolean);
  return (
    <Link href={row.href} className={`${DASH_CELL} ${dashCellEdge(index)}`}>
      <DashCellTop label={row.period ?? 'Forecast'} />
      {lead != null ? (
        <DashNumber num={String(lead)} unit="°F" side={side} />
      ) : (
        <span className="mt-2.5 block text-meta font-bold text-on-dark/80">Forecast unavailable</span>
      )}
      <DashName name={row.title} meta={lead != null ? meta : null} />
      <DashExtras lines={extras} />
    </Link>
  );
}

/** Home: today's NWS forecast for four summits, in the Live panel's style. */
export function SummitForecastPanel({ rows }: { rows: SummitForecast[] }) {
  return (
    <DashPanel label="Summit forecast" href="/weather/forecast" ariaLabel="Summit forecast">
      {rows.length === 0 ? (
        <p className="px-3.5 pb-3 pt-2 text-caption font-bold text-on-dark/80">No forecasts to show.</p>
      ) : (
        <DashGrid>
          {rows.map((row, i) => (
            <li key={row.href} className="min-w-0">
              <SummitCell row={row} index={i} />
            </li>
          ))}
        </DashGrid>
      )}
    </DashPanel>
  );
}
