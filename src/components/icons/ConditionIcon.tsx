import { conditionIcon } from '@/lib/icons/weather-condition';
import { Icon } from './Icon';

/**
 * A small picture of a forecast's own words ("Chance Rain Showers"). Draws
 * nothing when the words don't name weather we have an icon for. The words
 * themselves stay on the page, so the icon is decorative.
 */
export function ConditionIcon({
  text,
  isDaytime = true,
  className = 'h-6 w-6',
}: {
  text: string | null | undefined;
  isDaytime?: boolean | null;
  className?: string;
}) {
  const name = conditionIcon(text, isDaytime);
  if (!name) return null;
  return <Icon name={name} className={`shrink-0 ${className}`} />;
}
