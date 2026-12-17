import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { MapPopupCard } from './MapPopupCard';

test('the card shows its kind, reading with tag and age, links and source credit', () => {
  const html = renderToStaticMarkup(
    <MapPopupCard
      model={{
        title: 'Whiteface Summit',
        kindLabel: 'Weather station',
        reading: { value: '14°', label: 'Temperature', tag: 'Measured', age: '8 min ago' },
        details: ['Mountainside'],
        source: { name: 'NYS Mesonet', href: 'https://nysmesonet.org' },
        links: [{ kind: 'mountain', label: 'Forecast · Whiteface Mountain', href: '/places/whiteface-mountain', note: 'right here' }],
      }}
    />,
  );
  for (const text of ['Weather station', 'Whiteface Summit', '14°', 'Measured', '8 min ago', 'Mountainside', 'NYS Mesonet', 'right here']) {
    assert.ok(html.includes(text), text);
  }
  assert.ok(html.includes('href="/places/whiteface-mountain"'));
});

test('a card with nothing but a title still renders', () => {
  const html = renderToStaticMarkup(<MapPopupCard model={{ title: 'Spot', kindLabel: 'Pin', links: [] }} />);
  assert.ok(html.includes('Spot'));
});
