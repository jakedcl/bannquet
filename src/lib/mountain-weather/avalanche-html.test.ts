import assert from 'node:assert/strict';
import test from 'node:test';
import { sanitizeAvalancheHtml } from '@/lib/mountain-weather/avalanche-html';

test('sanitizeAvalancheHtml drops script tags and keeps links', () => {
  const out = sanitizeAvalancheHtml(
    '<p>Hi</p><script>alert(1)</script><a href="https://example.com">x</a>',
  );
  assert.match(out, /<p>Hi<\/p>/);
  assert.doesNotMatch(out, /script/i);
  assert.match(out, /href="https:\/\/example\.com"/);
});