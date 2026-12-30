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

test('long chats are trimmed to recent text instead of rejected', () => {
  const big = { type: 'tool-get_mountain_conditions', state: 'output-available', output: 'x'.repeat(50_000) };
  const history = [];
  for (let i = 0; i < 20; i += 1) {
    history.push({ id: `u${i}`, role: 'user', parts: [{ type: 'text', text: `question ${i}` }] });
    history.push({ id: `a${i}`, role: 'assistant', parts: [big, { type: 'text', text: 'y'.repeat(400) }] });
  }
  history.push({ id: 'last', role: 'user', parts: [{ type: 'text', text: 'which summits have stations?' }] });
  const result = checkAskMessages(history);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.ok(result.messages.length <= 12);
  assert.equal(result.messages[0].role, 'user');
  assert.equal(result.messages.at(-1)?.id, 'last');
  assert.ok(result.messages.every((m) => m.parts.every((p) => p.type === 'text')));
  assert.ok(JSON.stringify(result.messages).length < 16 * 1024);
});
