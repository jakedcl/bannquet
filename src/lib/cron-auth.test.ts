import assert from 'node:assert/strict';
import test from 'node:test';
import { authorizeCronRequest } from '@/lib/cron-auth';

test('cron route rejects missing or wrong bearer token', () => {
  const prior = process.env.CRON_SECRET;
  process.env.CRON_SECRET = 'test-cron-secret';
  try {
    assert.equal(authorizeCronRequest(new Request('https://example.com')), false);
    assert.equal(
      authorizeCronRequest(new Request('https://example.com', { headers: { authorization: 'Bearer wrong' } })),
      false,
    );
    assert.equal(
      authorizeCronRequest(new Request('https://example.com', { headers: { authorization: 'Bearer test-cron-secret' } })),
      true,
    );
  } finally {
    if (prior === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = prior;
  }
});

test('cron route fails closed when CRON_SECRET is unset', () => {
  const prior = process.env.CRON_SECRET;
  delete process.env.CRON_SECRET;
  try {
    assert.equal(
      authorizeCronRequest(new Request('https://example.com', { headers: { authorization: 'Bearer anything' } })),
      false,
    );
  } finally {
    if (prior === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = prior;
  }
});