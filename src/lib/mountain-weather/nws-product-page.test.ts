import assert from 'node:assert/strict';
import test from 'node:test';
import { isRawDataHref, nwsProductPage, readableSourceHref } from '@/lib/mountain-weather/nws-product-page';

test('NWS API bulletin addresses become the readable NWS page', () => {
  for (const tail of ['', '/latest']) {
    assert.equal(readableSourceHref(`https://api.weather.gov/products/types/PNS/locations/BTV${tail}`), nwsProductPage('BTV', 'PNS'));
  }
  assert.equal(readableSourceHref('https://www.weather.gov/btv'), 'https://www.weather.gov/btv');
});

test('raw data addresses are recognized', () => {
  assert.ok(isRawDataHref('https://api.avalanche.org/v2/public/products/map-layer/MWAC'));
  assert.ok(isRawDataHref('https://www.weather.gov/source/btv/rec/balloon.xml'));
  assert.ok(isRawDataHref('https://data.cocorahs.org/export/exportreports.aspx?ReportType=Daily&Format=CSV'));
  assert.ok(!isRawDataHref(nwsProductPage('BTV', 'AFD')));
});
