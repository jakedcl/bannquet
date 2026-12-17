import assert from 'node:assert/strict';
import test from 'node:test';
import { placesIndexRedirectPath, placesIndexRedirectPathFromRecord } from '@/lib/places-index-redirect';

test('places index redirects by kind', () => {
  assert.equal(placesIndexRedirectPath(new URLSearchParams()), '/peaks');
  assert.equal(placesIndexRedirectPath(new URLSearchParams('kind=mountains')), '/peaks');
  assert.equal(placesIndexRedirectPath(new URLSearchParams('kind=all')), '/peaks');
  assert.equal(placesIndexRedirectPath(new URLSearchParams('kind=freshwater')), '/fishing/freshwater');
  assert.equal(placesIndexRedirectPath(new URLSearchParams('kind=saltwater')), '/fishing/saltwater');
});

test('places index preserves q and state on mountain redirect', () => {
  assert.equal(
    placesIndexRedirectPath(new URLSearchParams('state=ny&q=marcy')),
    '/peaks?state=ny&q=marcy',
  );
  assert.equal(placesIndexRedirectPath(new URLSearchParams('view=map&state=vt')), '/peaks?state=vt&view=map');
});

test('places index drops region and kind on mountain redirect', () => {
  assert.equal(
    placesIndexRedirectPath(new URLSearchParams('region=adirondack-high-peaks&kind=mountains&state=nh')),
    '/peaks?state=nh',
  );
});

test('placesIndexRedirectPathFromRecord mirrors search params', () => {
  assert.equal(
    placesIndexRedirectPathFromRecord({ kind: 'freshwater', q: 'essex' }),
    '/fishing/freshwater?q=essex',
  );
});