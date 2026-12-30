import {
  ASK_INPUT_USD_PER_MILLION,
  ASK_INSTANCE_PER_MINUTE,
  ASK_OUTPUT_USD_PER_MILLION,
  ASK_PER_IP_PER_MINUTE,
} from '@/lib/ask/config';

type Bucket = { tokens: number; updatedAt: number };

const ipBuckets = new Map<string, Bucket>();
let instanceBucket: Bucket = { tokens: ASK_INSTANCE_PER_MINUTE, updatedAt: Date.now() };

function refill(bucket: Bucket, ratePerMinute: number, cap: number, now: number): Bucket {
  const elapsedMin = Math.max(0, now - bucket.updatedAt) / 60_000;
  return {
    tokens: Math.min(cap, bucket.tokens + elapsedMin * ratePerMinute),
    updatedAt: now,
  };
}

export function clientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const real = headers.get('x-real-ip')?.trim();
  return real || 'unknown';
}

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSec: number };

/** Test-only: reset in-memory per-IP and per-instance buckets. */
export function resetAskRateLimit(): void {
  ipBuckets.clear();
  instanceBucket = { tokens: ASK_INSTANCE_PER_MINUTE, updatedAt: Date.now() };
}

/**
 * 10 requests per minute per IP. The bucket starts full so a short burst still
 * passes; the 11th request in the same minute is refused.
 */
export function takeAskToken(ip: string, now = Date.now()): RateLimitResult {
  instanceBucket = refill(instanceBucket, ASK_INSTANCE_PER_MINUTE, ASK_INSTANCE_PER_MINUTE, now);
  if (instanceBucket.tokens < 1) {
    return { ok: false, retryAfterSec: 1 };
  }

  const current = ipBuckets.get(ip) ?? { tokens: ASK_PER_IP_PER_MINUTE, updatedAt: now };
  const filled = refill(current, ASK_PER_IP_PER_MINUTE, ASK_PER_IP_PER_MINUTE, now);
  if (filled.tokens < 1) {
    ipBuckets.set(ip, filled);
    const retryAfterSec = Math.max(1, Math.ceil((1 - filled.tokens) / (ASK_PER_IP_PER_MINUTE / 60)));
    return { ok: false, retryAfterSec };
  }

  instanceBucket = { ...instanceBucket, tokens: instanceBucket.tokens - 1 };
  ipBuckets.set(ip, { ...filled, tokens: filled.tokens - 1 });
  return { ok: true };
}

export function estimateAskSpendUsd(inputTokens: number, outputTokens: number): number {
  return (inputTokens / 1_000_000) * ASK_INPUT_USD_PER_MILLION + (outputTokens / 1_000_000) * ASK_OUTPUT_USD_PER_MILLION;
}

/** Kill switch: Ask stays off unless ASK_ENABLED=1. */
export function askEnabled(): boolean {
  return process.env.ASK_ENABLED === '1';
}

export function askHasModelKey(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}
