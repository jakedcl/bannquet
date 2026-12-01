import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  COOPS_NE_TIDE_CATALOG,
  thinTideStationsForZoom,
  tideStationsInBbox,
} from './coops-tide-catalog';

describe('coops tide catalog', () => {
  test('Northeast catalog loaded with water-temperature stations marked', () => {
    assert.ok(COOPS_NE_TIDE_CATALOG.length > 600);
    assert.ok(COOPS_NE_TIDE_CATALOG.some((s) => s.waterTemp));
    const wt = COOPS_NE_TIDE_CATALOG.filter((s) => s.waterTemp);
    assert.ok(wt.length >= 30 && wt.length <= 45);
  });

  test('thinning keeps water-temp stations and caps tide-only dots', () => {
    const sandy = tideStationsInBbox('-74.20,39.90,-73.90,40.50');
    assert.ok(sandy.length > 5);
    const z9 = thinTideStationsForZoom(sandy, 9);
    assert.ok(z9.every((s) => s.waterTemp));
    const z11 = thinTideStationsForZoom(sandy, 11);
    assert.ok(z11.length >= z9.length);
    assert.ok(z11.length <= 150);
  });

  test('Sandy Hook bbox includes Sandy Hook station', () => {
    const sandy = tideStationsInBbox('-74.20,39.90,-73.90,40.50');
    assert.ok(sandy.some((s) => s.id === '8531680'));
  });
});