import assert from 'node:assert/strict';
import test from 'node:test';
import { chatPollDelayMs } from './chat-poll';

test('the chat polls every 5 s while busy and backs off as the room goes quiet', () => {
  assert.equal(chatPollDelayMs(0), 5_000);
  assert.equal(chatPollDelayMs(59_999), 5_000);
  assert.equal(chatPollDelayMs(60_000), 15_000);
  assert.equal(chatPollDelayMs(299_999), 15_000);
  assert.equal(chatPollDelayMs(300_000), 30_000);
  assert.equal(chatPollDelayMs(3_600_000), 30_000);
});
