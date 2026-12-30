import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AskMarkdown } from '@/components/ask/AskMarkdown';

function render(text: string): string {
  return renderToStaticMarkup(createElement(AskMarkdown, { text }));
}

test('assistant markdown renders bold, lists, and links in a new tab', () => {
  const html = render('Wind is **13 mph**.\n\n- [Mount Washington](https://www.bannquet.com/places/mount-washington)');
  assert.match(html, /<strong[^>]*>13 mph<\/strong>/);
  assert.match(html, /<ul/);
  assert.match(html, /href="https:\/\/www\.bannquet\.com\/places\/mount-washington"/);
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.doesNotMatch(html, /\*\*13 mph\*\*/);
});

test('raw HTML and javascript links are not rendered as markup', () => {
  const html = render('Hello <script>alert(1)</script> and [bad](javascript:alert(1))');
  assert.doesNotMatch(html, /<script/i);
  assert.doesNotMatch(html, /javascript:/i);
});
