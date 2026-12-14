import type { IconName } from '@/components/icons/Icon';

/**
 * The icon for a forecast, read only from the forecaster's own words (the NWS
 * `shortForecast`, such as "Chance Rain Showers" or "Mostly Sunny"). It is a
 * picture of that text, never a guess: no words we know, no icon.
 *
 * The strongest weather in the text wins: thunder, then a wintry mix, snow,
 * rain, fog, then the sky (clouds, sun or moon), then wind on its own.
 */
export function conditionIcon(text: string | null | undefined, isDaytime: boolean | null = true): IconName | null {
  const words = (text ?? '').toLowerCase();
  if (!words.trim()) return null;
  const night = isDaytime === false;
  if (/thunder|t-storm|tstorm/.test(words)) return 'storm';
  if (/freezing|sleet|wintry mix|ice pellets|rain and snow|snow and rain|rain\/snow|snow\/rain/.test(words)) return 'mix';
  if (/snow|flurr|blizzard/.test(words)) return 'cloud_snow';
  if (/rain|shower|drizzle/.test(words)) return 'rain';
  if (/fog|haze|smoke|mist/.test(words)) return 'fog';
  if (/mostly cloudy|cloudy|overcast/.test(words) && !/partly cloudy/.test(words)) return 'cloud';
  if (/partly|mostly sunny|mostly clear|increasing clouds|decreasing clouds|becoming sunny/.test(words)) return night ? 'partly_night' : 'forecast';
  if (/sunny|clear|fair/.test(words)) return night ? 'clear_night' : 'sun';
  if (/wind|breezy|blustery/.test(words)) return 'wind';
  return null;
}
