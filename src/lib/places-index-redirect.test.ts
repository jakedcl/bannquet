import assert from 'node:assert/strict';
import test from 'node:test';
import { placesIndexRedirectPath, placesIndexRedirectPathFromRecord } from '@/lib/places-index-redirect';

test('places index redirects by kind', () => {
  assert.equal(placesIndexRedirectPath(new URLSearchParams()), '/weather?tab=places');
  assert.equal(placesIndexRedirectPath(new URLSearchParams('kind=mountains')), '/weather?tab=places&type=mountains');
  assert.equal(placesIndexRedirectPath(new URLSearchParams('kind=all')), '/weather?tab=places');
  assert.equal(placesIndexRedirectPath(new URLSearchParams('kind=freshwater')), '/weather?tab=places&type=freshwater');
  assert.equal(placesIndexRedirectPath(new URLSearchParams('kind=saltwater')), '/weather?tab=places&type=saltwater');
});

test('places index preserves q and state on redirect', () => {
  assert.equal(
    placesIndexRedirectPath(new URLSearchParams('state=ny&q=marcy')),
    '/weather?tab=places&state=ny&q=marcy',
  );
  assert.equal(
    placesIndexRedirectPath(new URLSearchParams('view=map&state=vt')),
    '/weather?tab=places&state=vt&view=map',
  );
});

test('places index keeps region on redirect', () => {
  assert.equal(
    placesIndexRedirectPath(new URLSearchParams('region=adirondack-high-peaks&kind=mountains&state=nh')),
    '/weather?tab=places&type=mountains&state=nh&region=adirondack-high-peaks',
  );
});

test('placesIndexRedirectPathFromRecord mirrors search params', () => {
  assert.equal(
    placesIndexRedirectPathFromRecord({ kind: 'freshwater', q: 'essex' }),
    '/weather?tab=places&type=freshwater&q=essex',
  );
});