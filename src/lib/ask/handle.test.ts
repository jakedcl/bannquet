import assert from 'node:assert/strict';
import test from 'node:test';
import { simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { handleAskRequest } from '@/lib/ask/handle';
import { ASK_INSTRUCTIONS, ASK_MODEL, ASK_SCOPE_REFUSAL } from '@/lib/ask/config';
import { estimateAskSpendUsd, resetAskRateLimit } from '@/lib/ask/rate-limit';
import {
  createMemoryAskUsageStore,
  runWithAskUsageStoreForTests,
  type AskUsageStore,
} from '@/lib/ask/spend';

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

async function withAskEnabled<T>(fn: () => Promise<T>): Promise<T> {
  const previous = process.env.ASK_ENABLED;
  process.env.ASK_ENABLED = '1';
  resetAskRateLimit();
  try {
    return await fn();
  } finally {
    if (previous === undefined) delete process.env.ASK_ENABLED;
    else process.env.ASK_ENABLED = previous;
  }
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
  await withAskEnabled(() =>
    runWithAskUsageStoreForTests(createMemoryAskUsageStore(), async () => {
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
    }),
  );
});

test('an off-topic question gets the mocked scope refusal', async () => {
  await withAskEnabled(() =>
    runWithAskUsageStoreForTests(createMemoryAskUsageStore(), async () => {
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
    }),
  );
});

test('Ask rate limit returns 429 after the per-IP cap', async () => {
  await withAskEnabled(() =>
    runWithAskUsageStoreForTests(createMemoryAskUsageStore(), async () => {
      const model = mockTextModel('Mount Marcy is windy.');
      for (let i = 0; i < 10; i += 1) {
        const ok = await handleAskRequest(askRequest('How windy is Mount Marcy?', '198.51.100.81'), { model });
        assert.equal(ok.status, 200);
        await ok.text();
      }
      const blocked = await handleAskRequest(askRequest('How windy is Mount Marcy?', '198.51.100.81'), { model });
      assert.equal(blocked.status, 429);
    }),
  );
});

test('an answered Ask request is recorded with tokens and estimated spend', async () => {
  const store = createMemoryAskUsageStore();
  await withAskEnabled(() =>
    runWithAskUsageStoreForTests(store, async () => {
      const model = mockTextModel('Mount Marcy is windy.');
      const response = await handleAskRequest(askRequest('How windy is Mount Marcy?', '198.51.100.82'), { model });
      assert.equal(response.status, 200);
      await response.text();
      assert.equal(store.rows.length, 1);
      assert.equal(store.rows[0]?.inputTokens, 12);
      assert.equal(store.rows[0]?.outputTokens, 24);
      assert.equal(store.rows[0]?.model, ASK_MODEL);
      assert.equal(store.rows[0]?.toolCallCount, 0);
      assert.equal(store.rows[0]?.estimatedUsd, estimateAskSpendUsd(12, 24));
    }),
  );
});

test('Ask is unavailable when the shared spend store cannot be read', async () => {
  const store: AskUsageStore = {
    async todayTotals() {
      throw new Error('neon down');
    },
    async record() {},
    async dailyTotalsSince() {
      return [];
    },
  };
  await withAskEnabled(() =>
    runWithAskUsageStoreForTests(store, async () => {
      let called = false;
      const model = new MockLanguageModelV4({
        doStream: async () => {
          called = true;
          return { stream: simulateReadableStream({ chunks: [] }) };
        },
      });
      const response = await handleAskRequest(askRequest('How windy is Mount Marcy?', '198.51.100.83'), { model });
      assert.equal(response.status, 503);
      const body = (await response.json()) as { error?: string };
      assert.equal(body.error, 'Ask Bannquet is unavailable right now.');
      assert.equal(called, false);
    }),
  );
});
