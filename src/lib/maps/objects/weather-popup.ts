import { relatedLinks } from '@/lib/maps/related-links';
import type { MapPopupModel } from '@/lib/maps/popup-model';

/** What a tapped weather-map point is called in the popup. Source names stay in the credit line, not here. */
const KIND_LABELS: Record<string, string> = {
  'weather-place': 'Mountain',
  'weather-forecast': 'Forecast point',
  'weather-station': 'Weather station',
  'weather-webcam': 'Webcam',
  'weather-snow': 'Snow sensor',
  'weather-observation': 'Observation',
  'weather-lsr': 'Snow report',
  'weather-aqi': 'Air quality',
  'weather-drought': 'Drought',
  'weather-avg': 'Avalanche guidance',
};

export type WeatherPopupInput = {
  type: string;
  name: string;
  href: string | null;
  detail: string | null;
  source: string | null;
  lat: number;
  lng: number;
};

/** The shared popup for a weather-map point: what it is, its page, and links to the mountain, peak and other maps. */
export function weatherPopupModel(input: WeatherPopupInput): MapPopupModel {
  const own = input.href && input.href !== '#' ? input.href : null;
  const links = relatedLinks({
    lat: input.lat,
    lng: input.lng,
    self: own ? { label: `Open ${input.name}`, href: own } : undefined,
    alsoOn: input.type === 'weather-station' || input.type === 'weather-webcam' ? ['community'] : [],
  });
  return {
    title: input.name,
    kindLabel: KIND_LABELS[input.type] ?? 'Weather',
    details: input.detail ? [input.detail] : [],
    source: input.source ? { name: input.source } : undefined,
    links,
  };
}
