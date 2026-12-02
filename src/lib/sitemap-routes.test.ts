import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { publicSitemapPaths } from '@/lib/sitemap-routes';

describe('public sitemap paths', () => {
  test('includes hub and list pages without dynamic segments', () => {
    const paths = publicSitemapPaths();
    for (const expected of [
      '/',
      '/map',
      '/map/community',
      '/pins',
      '/routes',
      '/peaks',
      '/weather/stations',
      '/fishing/freshwater',
      '/peak-finder',
    ]) {
      assert.ok(paths.includes(expected), expected);
    }
    assert.ok(paths.every((path) => !path.includes('[')));
    assert.ok(paths.every((path) => !path.includes('?')));
  });
});