import assert from 'node:assert/strict';
import test from 'node:test';
import { ASK_MAX_INPUT_CHARS } from '@/lib/ask/config';
import { checkAskMessages } from '@/lib/ask/input';

function userMessage(text: string) {
  return { id: 'm1', role: 'user' as const, parts: [{ type: 'text' as const, text }] };
}

test('a question longer than the input cap is refused', () => {
  const result = checkAskMessages([userMessage('x'.repeat(ASK_MAX_INPUT_CHARS + 1))]);
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.status, 400);
});

test('a short mountain question is accepted', () => {
  const result = checkAskMessages([userMessage('How windy is Mount Marcy?')]);
  assert.equal(result.ok, true);
});
