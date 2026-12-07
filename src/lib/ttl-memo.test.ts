import assert from 'node:assert/strict';
import test from 'node:test';
import { clearTtlMemo, rememberTtl } from './ttl-memo';

test('rememberTtl returns the first successful value until the TTL elapses', async () => {
  clearTtlMemo();
  let loads = 0;
  const load = async () => {
    loads += 1;
    return `v${loads}`;
  };
  assert.equal(await rememberTtl('k', 60_000, load), 'v1');
  assert.equal(await rememberTtl('k', 60_000, load), 'v1');
  assert.equal(loads, 1);
});

test('rememberTtl does not store a failed load, so the next call retries', async () => {
  clearTtlMemo();
  let loads = 0;
  const load = async () => {
    loads += 1;
    if (loads === 1) throw new Error('boom');
    return 'ok';
  };
  await assert.rejects(() => rememberTtl('fail', 60_000, load), /boom/);
  assert.equal(await rememberTtl('fail', 60_000, load), 'ok');
  assert.equal(loads, 2);
});

test('rememberTtl coalesces in-flight loads for the same key', async () => {
  clearTtlMemo();
  let loads = 0;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const load = async () => {
    loads += 1;
    await gate;
    return 'shared';
  };
  const first = rememberTtl('inflight', 60_000, load);
  const second = rememberTtl('inflight', 60_000, load);
  release();
  assert.deepEqual(await Promise.all([first, second]), ['shared', 'shared']);
  assert.equal(loads, 1);
});

test('rememberTtl reloads after the TTL expires', async () => {
  clearTtlMemo();
  let loads = 0;
  const load = async () => {
    loads += 1;
    return `v${loads}`;
  };
  assert.equal(await rememberTtl('exp', 1, load), 'v1');
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(await rememberTtl('exp', 1, load), 'v2');
  assert.equal(loads, 2);
});
