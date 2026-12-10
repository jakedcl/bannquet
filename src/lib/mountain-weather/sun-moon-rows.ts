import type { UsnoDaySky } from '@/lib/mountain-weather/sky-types';

export type SunMoonRow = {
  id: string;
  name: string;
  href: string;
  state: string;
  sectionTitle: string;
  sunrise: string | null;
  sunset: string | null;
  dayLength: string | null;
  moonPhase: string | null;
  moonIllumination: string | null;
};

function eventTime(day: UsnoDaySky, phen: string): string | null {
  return day.sunEvents.find((event) => event.phen === phen)?.display ?? null;
}

/** One place's sun and moon line for a day, straight from the US Naval Observatory fields; nothing is calculated here. */
export function sunMoonFromDay(base: Pick<SunMoonRow, 'id' | 'name' | 'href' | 'state' | 'sectionTitle'>, day: UsnoDaySky): SunMoonRow {
  return {
    ...base,
    sunrise: eventTime(day, 'Rise'),
    sunset: eventTime(day, 'Set'),
    dayLength: day.dayLength,
    moonPhase: day.curphase,
    moonIllumination: day.fracillum,
  };
}
