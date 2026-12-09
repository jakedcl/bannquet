/** MapLibre paint colors for the weather map explorer (literal hex; not checked by check:ui). */

export const WEATHER_MAP_PIN_COLORS: Record<string, string> = {
  'weather-place': '#8b4513',
  'weather-forecast': '#5c3a1e',
  'weather-station': '#444444',
  'weather-webcam': '#2d5016',
  'weather-snow': '#1a6b8a',
  'weather-observation': '#4a7c2a',
  'weather-lsr': '#6a8a9a',
  'weather-aqi': '#7a6a5a',
  'weather-drought': '#8a6a4a',
  'weather-avg': '#9a4a2a',
};

export const WEATHER_MAP_STROKE_LIGHT = '#ffffff';
export const WEATHER_MAP_STROKE_CLUSTER = '#fff';

export const WEATHER_MAP_AVALANCHE_FILL = '#9a4a2a';
export const WEATHER_MAP_AVALANCHE_LINE = '#5c3a1e';

export const WEATHER_MAP_OVERLAY_FILLS = {
  alerts: '#c45c26',
  zones: '#6a7a8a',
  spc: '#8a4a6a',
} as const;

export const WEATHER_MAP_SNOW_GRADIENT_STOPS = ['#d8eef7', '#5aa9d6', '#1a6b8a'] as const;