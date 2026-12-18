import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildFilterSearchParams,
  filterHref,
  readLocationQuery,
  replaceFilterLocation,
  shouldAdoptUrlQuery,
} from './filter-url-build';

test('shouldAdoptUrlQuery ignores pending history match but adopts external changes', () => {
  assert.equal(shouldAdoptUrlQuery('mount marcy extra', 'mount marcy', 'mount marcy'), false);
  assert.equal(shouldAdoptUrlQuery('foo', 'bar', null), true);
  assert.equal(shouldAdoptUrlQuery('foo', 'foo', null), false);
});

test('buildFilterSearchParams trims q and drops empty facets', () => {
  const params = buildFilterSearchParams(
    new URLSearchParams('state=ny&q=old'),
    ['q', 'state', 'kind'],
    { q: 'old', picked: { state: 'ny', kind: 'all' } },
    { q: '  mount marcy  ' },
  );
  assert.equal(params.get('q'), 'mount marcy');
  assert.equal(params.get('state'), 'ny');
  assert.equal(params.has('kind'), false);
});

test('buildFilterSearchParams removes q when cleared', () => {
  const params = buildFilterSearchParams(
    new URLSearchParams('q=test'),
    ['q'],
    { q: 'test', picked: {} },
    { q: '   ' },
  );
  assert.equal(params.has('q'), false);
});

test('filterHref omits trailing question mark when empty', () => {
  assert.equal(filterHref('/places', new URLSearchParams()), '/places');
  assert.equal(filterHref('/places', new URLSearchParams('q=a')), '/places?q=a');
});

test('replaceFilterLocation updates pathname search only', () => {
  const calls: string[] = [];
  const prevWindow = globalThis.window;
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      location: new URL('https://example.test/places?state=ny'),
      history: {
        state: {},
        replaceState(_state: unknown, _title: string, path: string) {
          calls.push(path);
        },
      },
    },
  });

  try {
    replaceFilterLocation('/places?state=ny&q=marcy');
    assert.deepEqual(calls, ['/places?state=ny&q=marcy']);
    assert.equal(readLocationQuery(), '');
  } finally {
    Object.defineProperty(globalThis, 'window', { configurable: true, value: prevWindow });
  }
});