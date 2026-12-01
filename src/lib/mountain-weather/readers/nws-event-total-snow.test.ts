import assert from 'node:assert/strict';
import test from 'node:test';
import {
  nwsEventTotalSnowImageUrl,
  NWS_EVENT_TOTAL_SNOW_MAX_AGE_H,
} from '@/lib/mountain-weather/readers/nws-event-total-snow';
import { MOUNTAIN_WFO_CODES } from '@/lib/mountain-weather/nws-office';

test('event total snow image URLs match NWS winter page pattern', () => {
  for (const office of MOUNTAIN_WFO_CODES) {
    assert.equal(
      nwsEventTotalSnowImageUrl(office),
      `https://www.weather.gov/images/${office.toLowerCase()}/winter/StormTotalSnow.jpg`,
    );
  }
});

test('event total snow max age is the stale label threshold only (graphics are never hidden)', () => {
  assert.equal(NWS_EVENT_TOTAL_SNOW_MAX_AGE_H, 18);
});