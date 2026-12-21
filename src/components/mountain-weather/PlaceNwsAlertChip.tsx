import Link from 'next/link';
import { tagClass, type TagKind } from '@/components/hub/Button';
import { conditionsTabHref } from '@/lib/conditions/hub-paths';
import { nwsAlertChipFromHazards } from '@/lib/mountain-weather/place-nws-hazards';
import type { WeatherHazard } from '@/types/weather';

function level(event: string): { label: string; tag: TagKind } {
  if (/warning/i.test(event)) return { label: 'Warning', tag: 'arrow' };
  if (/watch/i.test(event)) return { label: 'Watch', tag: 'arrow' };
  if (/advisory/i.test(event)) return { label: 'Advisory', tag: 'outline' };
  return { label: 'Statement', tag: 'outline' };
}

/** Compact NWS alert entry beside place tabs; full detail stays on the Alerts hub. */
export function PlaceNwsAlertChip({
  hazards,
  href = conditionsTabHref('alerts'),
}: {
  hazards: WeatherHazard[];
  href?: string;
}) {
  const chip = nwsAlertChipFromHazards(hazards);
  if (!chip) return null;
  const { label, tag } = level(chip.event);
  const severe = hazards.some(
    (hazard) => /warning/i.test(hazard.event) || hazard.severity === 'Severe' || hazard.severity === 'Extreme',
  );
  return (
    <Link
      href={href}
      className={`panel flex max-w-full shrink-0 items-center gap-2 border px-2.5 py-1.5 text-xs no-underline sm:px-3 ${
        severe ? 'border-danger/30 bg-danger/5' : 'border-warn/40 bg-warn-soft/50'
      }`}
      title="View active alerts"
    >
      <span className={tagClass(tag)}>{label}</span>
      <span className="min-w-0 truncate font-bold text-ink [overflow-wrap:anywhere]">
        {chip.event}
        {chip.more > 0 ? ` +${chip.more}` : ''}
      </span>
    </Link>
  );
}