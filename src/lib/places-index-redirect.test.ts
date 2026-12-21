import assert from 'node:assert/strict';
import test from 'node:test';
import { placesIndexRedirectPath, placesIndexRedirectPathFromRecord } from '@/lib/places-index-redirect';

test('places index redirects by kind', () => {
  assert.equal(placesIndexRedirectPath(new URLSearchParams()), '/?tab=places');
  assert.equal(placesIndexRedirectPath(new URLSearchParams('kind=mountains')), '/?tab=places&type=mountains');
  assert.equal(placesIndexRedirectPath(new URLSearchParams('kind=all')), '/?tab=places');
  assert.equal(placesIndexRedirectPath(new URLSearchParams('kind=freshwater')), '/?tab=places&type=freshwater');
  assert.equal(placesIndexRedirectPath(new URLSearchParams('kind=saltwater')), '/?tab=places&type=saltwater');
});

test('places index preserves q and state on redirect', () => {
  assert.equal(
    placesIndexRedirectPath(new URLSearchParams('state=ny&q=marcy')),
    '/?tab=places&state=ny&q=marcy',
  );
  assert.equal(
    placesIndexRedirectPath(new URLSearchParams('view=map&state=vt')),
    '/?tab=places&state=vt&view=map',
  );
});

test('places index keeps region on redirect', () => {
  assert.equal(
    placesIndexRedirectPath(new URLSearchParams('region=adirondack-high-peaks&kind=mountains&state=nh')),
    '/?tab=places&type=mountains&state=nh&region=adirondack-high-peaks',
  );
});

test('placesIndexRedirectPathFromRecord mirrors search params', () => {
  assert.equal(
    placesIndexRedirectPathFromRecord({ kind: 'freshwater', q: 'essex' }),
    '/?tab=places&type=freshwater&q=essex',
  );
});