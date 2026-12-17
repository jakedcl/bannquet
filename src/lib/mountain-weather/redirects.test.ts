import assert from 'node:assert/strict';
import test from 'node:test';
import { mountainWeatherRedirects } from './redirects';

test('legacy /weather state URLs redirect to /places', () => {
  const redirects = mountainWeatherRedirects();
  assert.ok(
    redirects.some(
      (row) => row.source === '/weather/new-york' && row.destination === '/places?state=ny' && row.permanent,
    ),
  );
  assert.ok(
    redirects.some(
      (row) =>
        row.source === '/weather/vermont/:section/:place'
        && row.destination === '/places/:place'
        && row.permanent,
    ),
  );
});