import assert from 'node:assert/strict';
import test from 'node:test';
import { simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { handleAskRequest } from '@/lib/ask/handle';
import { ASK_INSTRUCTIONS, ASK_SCOPE_REFUSAL } from '@/lib/ask/config';
import { resetAskRateLimit } from '@/lib/ask/rate-limit';

const usage = {
  inputTokens: { total: 12, noCache: 12, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 24, text: 24, reasoning: undefined },
};

function askRequest(text: string, ip = '198.51.100.80') {
  return new Request('http://localhost:3000/api/ask', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': ip,
    },
    body: JSON.stringify({
      messages: [{ id: 'u1', role: 'user', parts: [{ type: 'text', text }] }],
    }),
  });
}

function mockTextModel(text: string) {
  return new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: 'text-start', id: 'text-1' },
          { type: 'text-delta', id: 'text-1', delta: text },
          { type: 'text-end', id: 'text-1' },
          {
            type: 'finish',
            finishReason: { unified: 'stop', raw: undefined },
            logprobs: undefined,
            usage,
          },
        ],
      }),
    }),
  });
}

test('Ask stays off unless ASK_ENABLED=1', async () => {
  const previous = process.env.ASK_ENABLED;
  delete process.env.ASK_ENABLED;
  resetAskRateLimit();
  const response = await handleAskRequest(askRequest('How windy is Mount Marcy?'));
  assert.equal(response.status, 404);
  if (previous === undefined) delete process.env.ASK_ENABLED;
  else process.env.ASK_ENABLED = previous;
});

test('Ask refuses a question over the input cap before calling the model', async () => {
  const previous = process.env.ASK_ENABLED;
  process.env.ASK_ENABLED = '1';
  resetAskRateLimit();
  let called = false;
  const model = new MockLanguageModelV4({
    doStream: async () => {
      called = true;
      return {
        stream: simulateReadableStream({ chunks: [] }),
      };
    },
  });
  const response = await handleAskRequest(askRequest('x'.repeat(501)), { model });
  assert.equal(response.status, 400);
  assert.equal(called, false);
  if (previous === undefined) delete process.env.ASK_ENABLED;
  else process.env.ASK_ENABLED = previous;
});

test('an off-topic question gets the mocked scope refusal', async () => {
  const previous = process.env.ASK_ENABLED;
  process.env.ASK_ENABLED = '1';
  resetAskRateLimit();
  const model = mockTextModel(ASK_SCOPE_REFUSAL);
  const response = await handleAskRequest(askRequest('Write a poem about cats.'), { model });
  assert.equal(response.status, 200);
  const body = await response.text();
  assert.match(body, /only answer questions about Bannquet/);
  const prompt = JSON.stringify(model.doStreamCalls[0] ?? {});
  assert.match(prompt, /only outdoor, weather, and place questions/i);
  assert.ok(ASK_INSTRUCTIONS.includes('Never invent numbers'));
  assert.ok(ASK_INSTRUCTIONS.includes('flow verdict'));
  assert.ok(ASK_INSTRUCTIONS.includes('every NWS period'));
  if (previous === undefined) delete process.env.ASK_ENABLED;
  else process.env.ASK_ENABLED = previous;
});

test('Ask rate limit returns 429 after the per-IP cap', async () => {
  const previous = process.env.ASK_ENABLED;
  process.env.ASK_ENABLED = '1';
  resetAskRateLimit();
  const model = mockTextModel('Mount Marcy is windy.');
  for (let i = 0; i < 10; i += 1) {
    const ok = await handleAskRequest(askRequest('How windy is Mount Marcy?', '198.51.100.81'), { model });
    assert.equal(ok.status, 200);
    await ok.text();
  }
  const blocked = await handleAskRequest(askRequest('How windy is Mount Marcy?', '198.51.100.81'), { model });
  assert.equal(blocked.status, 429);
  if (previous === undefined) delete process.env.ASK_ENABLED;
  else process.env.ASK_ENABLED = previous;
});
