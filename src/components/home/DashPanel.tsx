import Link from 'next/link';
import { Icon, type IconName } from '@/components/icons/Icon';

/**
 * The home dashboard's panel family, matching the Live panel (`WeatherTicker`):
 * one dark-green stage, a header row link (yellow eyebrow + "All ›"), then a
 * hairline-divided grid of cells with big yellow numbers.
 */
export function DashPanel({
  label,
  icon,
  href,
  ariaLabel,
  children,
}: {
  label: string;
  icon?: IconName;
  href: string;
  ariaLabel: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={ariaLabel} className="panel panel-green">
      <Link
        href={href}
        className="flex min-h-11 items-center justify-between gap-3 px-3.5 pt-2.5 no-underline transition-colors hover:bg-on-dark/10 active:bg-on-dark/15"
      >
        <span className="eyebrow flex items-center gap-2 text-yellow">
          {icon ? <Icon name={icon} className="h-5 w-5 shrink-0" strokeWidth={2} /> : null}
          {label}
        </span>
        <span className="caps text-meta text-on-dark" aria-hidden="true">All ›</span>
      </Link>
      {children}
    </section>
  );
}

/** The hairline grid under the header: two columns, cells divided like the Live panel. */
export function DashGrid({ children }: { children: React.ReactNode }) {
  return <ul className="mx-3.5 grid min-w-0 grid-cols-2 border-t border-on-dark/20">{children}</ul>;
}

/** Edge classes for cell `index` in a two-column grid. */
export function dashCellEdge(index: number): string {
  const edge = index % 2 === 0 ? 'pr-3' : 'border-l border-on-dark/20 pl-3';
  return index >= 2 ? `${edge} border-t border-on-dark/20` : edge;
}

export const DASH_CELL =
  'block h-full min-w-0 py-3.5 no-underline transition-colors hover:bg-on-dark/10 active:bg-on-dark/15';

/** Small caps label on the left, a short note (age, "Forecast") on the right. */
export function DashCellTop({ label, note }: { label: string; note?: string | null }) {
  return (
    <span className="flex items-baseline justify-between gap-2">
      <span className="caps min-w-0 text-tag text-on-dark/70 [overflow-wrap:anywhere]">{label}</span>
      {note ? <span className="shrink-0 whitespace-nowrap text-tag text-on-dark/70">{note}</span> : null}
    </span>
  );
}

/** Big yellow number, white unit, and an optional plain note at the right. */
export function DashNumber({ num, unit, side }: { num: string; unit?: string | null; side?: React.ReactNode }) {
  return (
    <span className="mt-2.5 flex flex-wrap items-baseline gap-1">
      <span className="text-display font-bold leading-none tabular-nums tracking-tight text-yellow">{num}</span>
      {unit ? <span className="text-meta font-bold text-on-dark">{unit}</span> : null}
      {side ? <span className="ml-auto min-w-0 whitespace-nowrap pl-1 text-meta font-bold text-on-dark">{side}</span> : null}
    </span>
  );
}

/** The cell's full name (station, summit, gauge) and a meta line under it. */
export function DashName({ name, meta }: { name: string; meta?: string | null }) {
  return (
    <>
      <span className="mt-2.5 block text-meta font-bold leading-snug text-on-dark [overflow-wrap:anywhere]">{name}</span>
      {meta ? <span className="mt-0.5 block text-caption text-on-dark/70 [overflow-wrap:anywhere]">{meta}</span> : null}
    </>
  );
}

/** Extra lines, only for what the source reported, under a dashed hairline. */
export function DashExtras({ lines }: { lines: React.ReactNode[] }) {
  if (lines.length === 0) return null;
  return (
    <span className="mt-2 block space-y-0.5 border-t border-dashed border-on-dark/20 pt-1.5 text-caption text-on-dark/85">
      {lines.map((line, i) => (
        <span key={i} className="block [overflow-wrap:anywhere]">{line}</span>
      ))}
    </span>
  );
}
