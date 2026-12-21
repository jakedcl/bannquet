import assert from 'node:assert/strict';
import test from 'node:test';
import {
  afdKeyMessagesBody,
  afdKeyMessagesDisplayLines,
  afdKeyMessagesSection,
  stripAfdKeyMessagesDateline,
} from '@/lib/mountain-weather/afd-key-messages';
import { parseAfdProduct } from '@/lib/mountain-weather/parse/afd';

test('parses Key Messages from AFD dot section', () => {
  const text =
    '000\nFXUS61 KGYX 192310\nAFDGYX\n\nArea Forecast Discussion\nNational Weather Service Gray ME\n610 PM EST Thu Nov 19 2026\n\n\n.KEY MESSAGES...\nWindy.\nCold overnight.\n\n.DISCUSSION...\nLong prose here.\n\n$$\n';
  const parsed = parseAfdProduct(text, 'AFDGYX');
  const section = afdKeyMessagesSection(parsed);
  assert.ok(section);
  assert.match(section!.body, /Windy/);
  assert.equal(afdKeyMessagesBody(parsed), 'Windy.\nCold overnight.');
});

test('strips leading As of … EST dateline from Key Messages', () => {
  const raw = 'As of 230 AM EST Monday...\n\n1. Windy.\n2. Cold.';
  assert.equal(stripAfdKeyMessagesDateline(raw), '1. Windy.\n2. Cold.');
  const lines = afdKeyMessagesDisplayLines(raw);
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^1\./);
});

test('returns null when AFD has no Key Messages section', () => {
  const text = 'Area Forecast Discussion\n\n.DISCUSSION...\nOnly discussion.\n';
  const parsed = parseAfdProduct(text, null);
  assert.equal(afdKeyMessagesSection(parsed), null);
  assert.equal(afdKeyMessagesBody(parsed), null);
});