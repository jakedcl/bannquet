import assert from 'node:assert/strict';
import test from 'node:test';
import { safeNextPath, signInPath } from './sign-in-next';

test('safeNextPath allows normal same-origin paths', () => {
  assert.equal(safeNextPath('/weather'), '/weather');
  assert.equal(safeNextPath('/posts?tab=1'), '/posts?tab=1');
});

test('safeNextPath rejects protocol-relative and absolute URLs', () => {
  assert.equal(safeNextPath('//evil.com'), null);
  assert.equal(safeNextPath('https://evil.com'), null);
  assert.equal(safeNextPath('/\\evil.com'), null);
});

test('safeNextPath rejects control characters and tab-slash open redirects', () => {
  assert.equal(safeNextPath('/\t/evil.com'), null);
  assert.equal(safeNextPath('/\n/evil.com'), null);
  assert.equal(safeNextPath('/\revil.com'), null);
  assert.equal(safeNextPath('/foo\x00bar'), null);
});

test('safeNextPath rejects blocked auth paths', () => {
  assert.equal(safeNextPath('/sign-in'), null);
  assert.equal(safeNextPath('/sign-up'), null);
});

test('signInPath omits next when unsafe', () => {
  assert.equal(signInPath('/\t/evil.com'), '/sign-in');
  assert.equal(signInPath('/map'), '/sign-in?next=%2Fmap');
});