import assert from 'node:assert/strict';
import test from 'node:test';
import { decodeHtmlEntities, stripHtmlToPlainText } from '@/lib/mountain-weather/avalanche-plain-text';

test('stripHtmlToPlainText removes tags and decodes entities', () => {
  const raw = '<p>Welcome to the Department&rsquo;s forecast &ndash; check&nbsp;terrain.</p>';
  assert.equal(
    stripHtmlToPlainText(raw),
    "Welcome to the Department's forecast – check terrain.",
  );
});

test('decodeHtmlEntities handles numeric references', () => {
  assert.equal(decodeHtmlEntities('&#8211;'), '–');
});