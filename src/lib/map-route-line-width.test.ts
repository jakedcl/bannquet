import assert from 'node:assert/strict';
import test from 'node:test';
import {
  exploreRouteCasingWidth,
  exploreRouteLineWidth,
  groupMapRouteLineWidth,
} from './map-route-line-width';

function defaultStop(expr: unknown[]): unknown[] {
  return expr[3] as unknown[];
}

test('route line widths scale with zoom via interpolate', () => {
  const line = exploreRouteLineWidth();
  assert.equal(line[0], 'case');
  const defaultWidth = defaultStop(line);
  assert.equal(defaultWidth[0], 'interpolate');
  assert.equal(defaultWidth[3], 5);
  assert.equal(defaultWidth[4], 1);
  assert.equal(defaultWidth[9], 12);
  assert.equal(defaultWidth[10], 2.75);
  assert.equal(groupMapRouteLineWidth(), defaultWidth);
});

test('casing is wider than the line at each zoom stop', () => {
  const casing = defaultStop(exploreRouteCasingWidth());
  const line = defaultStop(exploreRouteLineWidth());
  for (let i = 4; i < casing.length; i += 2) {
    const casingW = casing[i + 1] as number;
    const lineW = line[i + 1] as number;
    assert.ok(casingW > lineW, `stop ${casing[i]}: casing ${casingW} > line ${lineW}`);
  }
});