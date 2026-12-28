export type WeatherPoint = {
  gridId: string;
  gridX: number;
  gridY: number;
  forecast: string;
  forecastHourly: string;
};

export type Measurement = {
  value: number | null;
  unitCode: string;
};

export type CloudLayer = {
  base: Measurement;
  amount: string;
};

export interface WeatherHazard {
  id: string;
  event: string;
  headline?: string;
  description?: string;
  severity?: string;
  instruction?: string;
  areaDesc?: string;
}

export type GridValueSample = {
  validTime: string;
  value: number | null;
  label: string;
};

export type GridExtras = {
  /** NWS grid cell elevation in feet, when the API provides it. */
  elevationFt: number | null;
  snowLevel: GridValueSample[];
  snowfallAmount: GridValueSample[];
  iceAccumulation: GridValueSample[];
  ceilingHeight: GridValueSample[];
  visibility?: GridValueSample[];
  dewpoint: GridValueSample[];
  skyCover: GridValueSample[];
  quantitativePrecipitation: GridValueSample[];
  probabilityOfThunderstorm: GridValueSample[];
  windChill: GridValueSample[];
  heatIndex: GridValueSample[];
  apparentTemperature: GridValueSample[];
  relativeHumidity: GridValueSample[];
};

/** One NWS grid interval: start (ms), length in hours, value in US units. */
export type GridSpan = [startMs: number, hours: number, value: number];

/** Model snow and water amounts for one place, used past the end of the NWS amounts. */
export type ModelAmounts = {
  /** ISO time the model run started. */
  runAt: string;
  snowIn: GridSpan[];
  waterIn: GridSpan[];
};

/** Whole-week NWS grid series the place forecast chart reads. */
export type ForecastSpans = {
  snowIn: GridSpan[];
  /** NWS quantitative precipitation: rain plus melted snow. */
  waterIn: GridSpan[];
  skyCoverPct: GridSpan[];
  ceilingFt: GridSpan[];
  gustMph: GridSpan[];
  windChillF: GridSpan[];
  heatIndexF: GridSpan[];
  apparentF: GridSpan[];
  humidityPct: GridSpan[];
};

export interface WeatherData {
  temperature: number | null;
  apparentTemperature?: number | null;
  windChill?: number | null;
  heatIndex?: number | null;
  /** NWS grid `apparentTemperature` for this hour (forecast), not a measured reading. */
  feelsLike: number | null;
  relativeHumidity?: number | null;
  conditions: string[];
  windSpeed: string | null;
  windDirection: string | null;
  windGust?: number | null;
  summitWind?: number | null;
  precipitation: number | null;
  snowLevel?: number | null;
  snowAmount?: number | null;
  iceAccumulation?: number | null;
  visibility?: number | null;
  dewpoint?: number | null;
  skyCover?: number | null;
  quantitativePrecipitation?: number | null;
  probabilityOfThunderstorm?: number | null;
  ceilingHeight?: number | null;
  gridExtras?: GridExtras | null;
  forecastSpans?: ForecastSpans | null;
  hazards: WeatherHazard[];
  /** Start time of the current hourly period; null when the API sends none. */
  timestamp: string | null;
  /** NWS `updateTime` of the 12-hour forecast: when it was issued. */
  forecastIssuedAt?: string | null;
  icon?: string;
  hourlyForecast?: ForecastSnippet[];
  dailyForecast?: ForecastSnippet[];
  /** NWS 12-hour periods, with the original names (Tonight, Thursday, Thursday Night). */
  forecastPeriods?: ForecastSnippet[];
}

export type ForecastSnippet = {
  name: string;
  startTime: string;
  temperature: number;
  windSpeed?: string;
  windDirection?: string;
  windGust?: string;
  shortForecast?: string;
  detailedForecast?: string;
  precipChance?: number | null;
  /** NWS grid weather layer (coverage, type, intensity) for this hour. */
  gridWeather?: string | null;
  gridWeatherCoverage?: string | null;
  gridWeatherType?: string | null;
  gridWeatherIntensity?: string | null;
  isDaytime?: boolean;
  icon?: string;
  secondaryTemp?: number;
  secondaryForecast?: string;
};

export type WeatherAlert = {
  id: string;
  areaDesc: string;
  headline: string;
  description: string;
  severity: string;
  urgency: string;
  event: string;
  effective: string;
  expires: string;
};

export type ForecastPeriod = {
  number: number;
  name: string;
  startTime: string;
  endTime: string;
  isDaytime: boolean;
  temperature: number;
  temperatureUnit: string;
  temperatureTrend: string | null;
  windSpeed: string;
  windDirection: string;
  windGust?: string | null;
  icon: string;
  shortForecast: string;
  detailedForecast: string;
  probabilityOfPrecipitation: Measurement;
};

export type Forecast = {
  periods: ForecastPeriod[];
  updated: string;
};

export type RadarLayer = {
  id: string;
  name: string;
  url: string;
  type: 'precipitation' | 'radar' | 'satellite' | 'lightning';
  opacity: number;
  visible: boolean;
};

export type Location = {
  lat: number;
  lon: number;
  name: string;
  elevation: number;
};

export type SkyCondition = 'IO' | 'OB' | 'AB' | null; // IO = In and out of clouds, OB = Obscured, AB = Above clouds

export type MountainForecastPeriod = {
  name: string;  // e.g. "TONIGHT", "WEDNESDAY"
  forecast: string;
  temperature: number;
  windChill: number;
  windSpeed: number;
  windGust: number;
  windDirection: string;
  skyCover: number;
  precipitationChance: number;
  snowAmount: number;
  iceAccumulation: number;
  skyCondition: SkyCondition;
};

export type MountainForecast = {
  location: string;
  elevation: number;
  lastUpdated: string;
  periods: MountainForecastPeriod[];
  hourly: {
    time: string;
    temperature: number;
    windChill: number;
    windSpeed: number;
    windGust: number;
    precipChance: number;
    snowAmount: number;
    iceAccumulation: number;
    skyCover: number;
  }[];
};

export type Mountain = {
  name: string;
  region: string;
  lat: number;
  lon: number;
  elevation: number;
}; 