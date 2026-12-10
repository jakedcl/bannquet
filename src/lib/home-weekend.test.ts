import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import { mainMountainHeadline, weekendDaysFromBaseline } from '@/lib/home-weekend';

function result(periods: NonNullable<BaselineForecast['forecastPeriods']> | null): SourceResult<BaselineForecast> {
  return {
    status: periods ? 'ok' : 'error',
    data: periods ? ({ hazards: [], forecastPeriods: periods } as unknown as BaselineForecast) : null,
    issuedAt: null,
    validFrom: null,
    validTo: null,
    sourceUrl: 'https://api.weather.gov/points/0,0',
  };
}

const square = (lng: number, lat: number): GeoJSON.Geometry => ({
  type: 'Polygon',
  coordinates: [[[lng - 0.5, lat - 0.5], [lng + 0.5, lat - 0.5], [lng + 0.5, lat + 0.5], [lng - 0.5, lat + 0.5], [lng - 0.5, lat - 0.5]]],
});
const alert = (event: string, severity: string, lng: number, lat: number): GeoJSON.Feature => ({
  type: 'Feature',
  geometry: square(lng, lat),
  properties: { event, severity },
});

describe('weekendDaysFromBaseline', () => {
  it('takes the NWS daytime Saturday and Sunday periods as written', () => {
    // 2026-12-12 is a Saturday.
    const days = weekendDaysFromBaseline(
      result([
        { name: 'Friday', startTime: '2026-12-11T06:00:00-05:00', temperature: 40, isDaytime: true },
        { name: 'Saturday', startTime: '2026-12-12T06:00:00-05:00', temperature: 31, isDaytime: true, windDirection: 'NW', windSpeed: '10 to 15 mph', windGust: '30 mph', shortForecast: 'Mostly Cloudy' },
        { name: 'Saturday Night', startTime: '2026-12-12T18:00:00-05:00', temperature: 18, isDaytime: false },
        { name: 'Sunday', startTime: '2026-12-13T06:00:00-05:00', temperature: 28, isDaytime: true },
      ]),
    );
    assert.deepEqual(days, [
      { day: 'Sat', tempF: 31, wind: 'NW 10 to 15 mph, gusts 30 mph', phrase: 'Mostly Cloudy' },
      { day: 'Sun', tempF: 28, wind: null, phrase: null },
    ]);
  });

  it('leaves out a day the forecast does not cover and returns nothing on a failed read', () => {
    const days = weekendDaysFromBaseline(
      result([{ name: 'Sunday', startTime: '2026-12-13T06:00:00-05:00', temperature: 28, isDaytime: true }]),
    );
    assert.deepEqual(days.map((d) => d.day), ['Sun']);
    assert.deepEqual(weekendDaysFromBaseline(result(null)), []);
  });
});

describe('mainMountainHeadline', () => {
  const places = [
    { name: 'Mount Marcy', lat: 44, lng: -74 },
    { name: 'Mount Washington', lat: 44.3, lng: -71.3 },
    { name: 'Katahdin', lat: 46, lng: -69 },
  ];

  it('says there are no alerts when none cover a main mountain', () => {
    const out = mainMountainHeadline(true, [alert('Wind Advisory', 'Minor', -100, 40)], places);
    assert.equal(out.text, 'No weather alerts on the main mountains right now.');
    assert.equal(out.event, null);
  });

  it('names the highest-severity alert and how many other mountains share it', () => {
    const out = mainMountainHeadline(
      true,
      [alert('Wind Advisory', 'Minor', -74, 44), alert('Winter Storm Warning', 'Severe', -71.3, 44.3), alert('Winter Storm Warning', 'Severe', -69, 46)],
      places,
    );
    assert.equal(out.text, 'Winter Storm Warning over Mount Washington and 1 other main mountain.');
    assert.equal(out.event, 'Winter Storm Warning');
  });

  it('does not claim "no alerts" when the alerts could not be read', () => {
    assert.match(mainMountainHeadline(false, [], places).text, /did not load/);
  });
});
