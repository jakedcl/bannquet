import { relatedLinks } from '@/lib/maps/related-links';
import type { MapPopupModel } from '@/lib/maps/popup-model';
import type { BriefPointForecast } from '@/lib/weather-point-brief';

export function formatMapCoord(lat: number, lng: number): string {
  const latLabel = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}`;
  const lngLabel = `${Math.abs(lng).toFixed(2)}°${lng >= 0 ? 'E' : 'W'}`;
  return `${latLabel}, ${lngLabel}`;
}

export function windDetail(windSpeed: string | null, windDirection: string | null): string | null {
  const speed = windSpeed?.trim();
  if (!speed) return null;
  const dir = windDirection?.trim();
  if (dir && dir !== 'N' && dir !== 'Calm') {
    return `Wind ${dir} ${speed}`;
  }
  return `Wind ${speed}`;
}

/** Popup while the NWS read is in flight. */
export function pointForecastLoadingModel(lat: number, lng: number): MapPopupModel {
  return {
    title: formatMapCoord(lat, lng),
    kindLabel: 'NWS grid forecast',
    details: ['Loading forecast…'],
    links: relatedLinks({ lat, lng }),
    source: { name: 'National Weather Service', href: 'https://www.weather.gov/' },
  };
}

export function pointForecastErrorModel(lat: number, lng: number): MapPopupModel {
  return {
    title: formatMapCoord(lat, lng),
    kindLabel: 'NWS grid forecast',
    note: 'Forecast could not be loaded for this spot.',
    links: relatedLinks({ lat, lng }),
    source: { name: 'National Weather Service', href: 'https://www.weather.gov/' },
  };
}

/** Brief grid forecast for a map tap that is not already a feature popup. */
export function pointForecastPopupModel(lat: number, lng: number, brief: BriefPointForecast): MapPopupModel {
  const wind = windDetail(brief.windSpeed, brief.windDirection);
  return {
    title: formatMapCoord(lat, lng),
    kindLabel: 'NWS grid forecast',
    reading: {
      value: `${Math.round(brief.temperature)}°`,
      label: brief.periodName,
      tag: 'Forecast',
    },
    details: [brief.shortForecast, wind].filter((line): line is string => Boolean(line)),
    links: relatedLinks({ lat, lng }),
    source: { name: 'National Weather Service', href: 'https://www.weather.gov/' },
  };
}