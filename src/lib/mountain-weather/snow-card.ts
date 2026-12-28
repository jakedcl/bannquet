import { snowInchesText } from '@/lib/mountain-weather/snow-amount-text';
import { calendarDayEt } from '@/lib/mountain-weather/forecast-matrix';

/** "2 NE Keene Valley" (how spotters write it) -> "2 mi NE of Keene Valley". */
export function reportPlace(city: string | null | undefined): string {
  if (!city) return 'Place not given';
  return city.replace(/^(\d+(?:\.\d+)?)\s+([NESW]{1,3})\s+(?=\S)/, '$1 mi $2 of ');
}

/** "4.2 in", from a report's number and unit; plain when the unit is missing. */
export function reportAmount(magnitude: number | null, unit: string | null | undefined): string {
  if (magnitude === null) return 'No amount';
  if (/^inch(es)?$/i.test(unit ?? '')) return snowInchesText(magnitude);
  return `${magnitude} ${unit ?? ''}`.trim();
}

/** "Dec 25" when text was written before today, so "unlikely today" is never read as today's. */
export function writtenBeforeToday(issuedAt: string | null | undefined, nowMs = Date.now()): string | null {
  if (!issuedAt || !Number.isFinite(Date.parse(issuedAt))) return null;
  const today = calendarDayEt(new Date(nowMs).toISOString());
  if (calendarDayEt(issuedAt) >= today) return null;
  return new Date(issuedAt).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric' });
}
