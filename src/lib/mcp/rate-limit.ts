export const MCP_MAX_BODY_BYTES = 16 * 1024;
export const MCP_PER_IP_PER_MINUTE = 60;
export const MCP_PER_IP_BURST = 20;
export const MCP_INSTANCE_PER_MINUTE = 600;

type Bucket = { tokens: number; updatedAt: number };

const ipBuckets = new Map<string, Bucket>();
let instanceBucket: Bucket = { tokens: MCP_INSTANCE_PER_MINUTE, updatedAt: Date.now() };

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

/** Test-only: reset in-memory buckets. */
export function resetMcpRateLimit(): void {
  ipBuckets.clear();
  instanceBucket = { tokens: MCP_INSTANCE_PER_MINUTE, updatedAt: Date.now() };
}

/**
 * 60 requests per minute per IP. The bucket starts full so a short burst of 20
 * still passes; the 61st request in the same minute is refused.
 */
export function takeMcpToken(ip: string, now = Date.now()): RateLimitResult {
  instanceBucket = refill(instanceBucket, MCP_INSTANCE_PER_MINUTE, MCP_INSTANCE_PER_MINUTE, now);
  if (instanceBucket.tokens < 1) {
    return { ok: false, retryAfterSec: 1 };
  }

  const current = ipBuckets.get(ip) ?? { tokens: MCP_PER_IP_PER_MINUTE, updatedAt: now };
  const filled = refill(current, MCP_PER_IP_PER_MINUTE, MCP_PER_IP_PER_MINUTE, now);
  if (filled.tokens < 1) {
    ipBuckets.set(ip, filled);
    const retryAfterSec = Math.max(1, Math.ceil((1 - filled.tokens) / (MCP_PER_IP_PER_MINUTE / 60)));
    return { ok: false, retryAfterSec };
  }

  instanceBucket = { ...instanceBucket, tokens: instanceBucket.tokens - 1 };
  ipBuckets.set(ip, { ...filled, tokens: filled.tokens - 1 });
  return { ok: true };
}

export function mcpDisabled(): boolean {
  return process.env.MCP_DISABLED === '1';
}
