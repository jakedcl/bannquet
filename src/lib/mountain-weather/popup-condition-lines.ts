import { formatPlaceTemp, formatPlaceWind } from '@/lib/mountain-weather/hub-glance';

/** Wind strings from `windLabel` / the directory already include a “Wind …” prefix. */
export function popupWindLine(wind: string | null | undefined): string | null {
  const trimmed = wind?.trim();
  return trimmed ? trimmed : null;
}

export type PlaceMapPopupFacts = {
  phrase: string | null;
  tempF: number | null;
  wind: string | null;
  alert: string | null;
};

export function placeMapPopupDetailLines(facts: PlaceMapPopupFacts): string[] {
  const lines: string[] = [];
  if (facts.phrase) lines.push(facts.phrase);
  const wind = popupWindLine(facts.wind);
  if (wind) lines.push(wind);
  if (facts.alert) lines.push(`Alert: ${facts.alert}`);
  return lines;
}

export function placeMapNowPhrase(tempF: number | null, hasForecast: boolean): string {
  if (!hasForecast) return 'Open the place page for live readings';
  if (tempF != null) return `Now ${formatPlaceTemp(tempF)}`;
  return 'No current reading';
}

export function formatPopupWindForTable(wind: string | null): string {
  return formatPlaceWind(wind);
}