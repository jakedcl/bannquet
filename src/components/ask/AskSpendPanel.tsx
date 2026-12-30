import Link from 'next/link';
import type { AskSpendSummary } from '@/lib/ask/spend';

function formatUsd(value: number): string {
  if (value === 0) return '$0';
  if (value < 0.01) return `$${value.toFixed(4)}`;
  return `$${value.toFixed(2)}`;
}

function pct(value: number, cap: number): number {
  if (cap <= 0) return 0;
  return Math.min(100, Math.max(0, (value / cap) * 100));
}

function barTone(percent: number): string {
  if (percent >= 90) return 'bg-danger';
  if (percent >= 60) return 'bg-warn';
  return 'bg-ok';
}

function CapBar({ label, value, cap, display }: { label: string; value: number; cap: number; display: string }) {
  const percent = pct(value, cap);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-heading text-meta uppercase">{label}</span>
        <span className="tabular-nums">{display}</span>
      </div>
      <div
        className="mt-1 h-3 overflow-hidden rounded-full bg-surface-sunken"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={cap}
        aria-valuenow={value}
      >
        <div className={`h-full rounded-full ${barTone(percent)}`} style={{ width: `${Math.max(percent, value > 0 ? 2 : 0)}%` }} />
      </div>
    </div>
  );
}

/** The last 7 UTC days, oldest first, with empty days filled in. */
function lastSevenDays(summary: AskSpendSummary, now = Date.now()) {
  const byDay = new Map(summary.days.map((row) => [row.day, row]));
  const out: Array<{ day: string; requests: number; spendUsd: number }> = [];
  for (let i = 6; i >= 0; i -= 1) {
    const day = new Date(now - i * 86_400_000).toISOString().slice(0, 10);
    const row = byDay.get(day);
    out.push({ day, requests: row?.requests ?? 0, spendUsd: row?.spendUsd ?? 0 });
  }
  return out;
}

function SevenDayChart({ summary }: { summary: AskSpendSummary }) {
  const days = lastSevenDays(summary);
  const max = Math.max(...days.map((d) => d.spendUsd), 0);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-heading text-meta uppercase">Last 7 days</span>
        <span className="tabular-nums">
          {summary.last7Days.requests} questions · {formatUsd(summary.last7Days.spendUsd)}
        </span>
      </div>
      <div className="mt-2 flex h-20 items-end gap-1.5" aria-label="Spend per day, last 7 days">
        {days.map((d) => {
          const h = max > 0 ? Math.max((d.spendUsd / max) * 100, d.spendUsd > 0 ? 6 : 0) : 0;
          const weekday = new Date(`${d.day}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
          return (
            <div key={d.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${d.day}: ${d.requests} questions, ${formatUsd(d.spendUsd)}`}>
              <div className="flex w-full flex-1 items-end rounded-sm bg-surface-gray">
                <div className="w-full rounded-sm bg-brand" style={{ height: `${h}%` }} />
              </div>
              <span className="text-[10px] uppercase text-ink-3">{weekday}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AskSpendPanel({ summary, showAdminLink = false }: { summary: AskSpendSummary | null; showAdminLink?: boolean }) {
  if (!summary) {
    return (
      <div className="rounded-card border border-hairline bg-surface-cream p-3 text-sm">
        Ask spend could not be read from the database right now.
      </div>
    );
  }
  return (
    <section aria-label="Ask spend (admin only)" className="grid gap-3 rounded-card border border-hairline bg-surface-cream p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-heading text-sm uppercase">Ask spend · admin only</h2>
        <span className="text-xs text-ink-3">
          This month {formatUsd(summary.thisMonth.spendUsd)}
          {showAdminLink ? (
            <>
              {' · '}
              <Link href="/admin" className="underline">
                Admin
              </Link>
            </>
          ) : null}
        </span>
      </div>
      <CapBar
        label="Today's spend"
        value={summary.today.spendUsd}
        cap={summary.spendCapUsd}
        display={`${formatUsd(summary.today.spendUsd)} of ${formatUsd(summary.spendCapUsd)}`}
      />
      <CapBar
        label="Today's questions"
        value={summary.today.requests}
        cap={summary.requestCap}
        display={`${summary.today.requests} of ${summary.requestCap}`}
      />
      <SevenDayChart summary={summary} />
      <p className="text-xs text-ink-3">Estimated from list prices; caps reset at midnight UTC (7 PM ET).</p>
    </section>
  );
}
