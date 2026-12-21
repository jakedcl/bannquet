import Link from 'next/link';
import type { ConditionsAlertsStripModel } from '@/lib/conditions/conditions-alerts-strip-data';

export function ConditionsAlertsStripView({ model }: { model: ConditionsAlertsStripModel }) {
  const { countLabel, mobile, desktopMd, desktopLg, href, severe } = model;

  return (
    <Link
      href={href}
      aria-live="polite"
      className={`flex w-full min-h-10 items-center gap-2 rounded-panel border border-hairline px-3 py-2 text-sm no-underline sm:gap-3 ${
        severe ? 'bg-danger/5' : 'bg-warn-soft/40'
      }`}
    >
      <span className="flex shrink-0 items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wide text-danger">
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${severe ? 'bg-danger' : 'bg-warn'}`}
          aria-hidden
        />
        {countLabel}
      </span>
      <span className="min-w-0 flex-1 truncate text-xs normal-case text-ink sm:hidden" title={mobile}>
        {mobile}
      </span>
      <span
        className="hidden min-w-0 flex-1 truncate text-xs normal-case text-ink sm:block lg:hidden"
        title={desktopMd}
      >
        {desktopMd}
      </span>
      <span
        className="hidden min-w-0 flex-1 truncate text-xs normal-case text-ink lg:block"
        title={desktopLg}
      >
        {desktopLg}
      </span>
      <span className="shrink-0 text-xs font-bold text-ink underline decoration-danger/40 underline-offset-2">
        View alerts →
      </span>
    </Link>
  );
}