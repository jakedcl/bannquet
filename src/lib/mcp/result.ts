import { formatAge } from '@/lib/fishing/readings';
import { CatalogUnavailableError } from '@/lib/catalog/load';
import { bannquetUrl } from '@/lib/mcp/links';

export const STRUCTURED_CONTENT_MAX_BYTES = 8 * 1024;
export const TEXT_CUT = 400;

export type McpSourceStatus = 'ok' | 'stale' | 'unavailable' | 'seasonal-off';

export type McpSource = {
  name: string;
  updatedAt: string | null;
  updatedAgo: string | null;
  status: McpSourceStatus;
};

export type McpEnvelope<T> = {
  bannquetUrl: string;
  generatedAt: string;
  sources: McpSource[];
  notes: string[];
  data: T;
};

export type McpToolResult = {
  content: { type: 'text'; text: string }[];
  structuredContent: McpEnvelope<unknown>;
  isError?: boolean;
};

export function mapSourceStatus(status: string | null | undefined): McpSourceStatus {
  if (status === 'stale') return 'stale';
  if (status === 'seasonal-off') return 'seasonal-off';
  if (status === 'ok' || status === 'link-only' || status === 'not-in-issuance') return 'ok';
  return 'unavailable';
}

export function updatedAgo(iso: string | null | undefined, now = Date.now()): string | null {
  if (!iso) return null;
  const age = formatAge(iso, now);
  if (age) return age;
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return null;
  return new Date(time).toLocaleDateString('en-US', {
    timeZone: 'America/New_York',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function sourceOf(
  name: string,
  issuedAt: string | null | undefined,
  status: string | null | undefined,
  now = Date.now(),
): McpSource {
  return {
    name,
    updatedAt: issuedAt ?? null,
    updatedAgo: updatedAgo(issuedAt, now),
    status: mapSourceStatus(status),
  };
}

export function cutText(value: string | null | undefined, max = TEXT_CUT): string | null {
  if (!value) return null;
  const text = value.replace(/\s+/g, ' ').trim();
  if (!text) return null;
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

export function envelope<T>(input: {
  path: string;
  sources: McpSource[];
  notes?: string[];
  data: T;
  now?: Date;
}): McpEnvelope<T> {
  return {
    bannquetUrl: bannquetUrl(input.path),
    generatedAt: (input.now ?? new Date()).toISOString(),
    sources: input.sources,
    notes: input.notes ?? [],
    data: input.data,
  };
}

export function structuredBytes(value: unknown): number {
  return Buffer.byteLength(JSON.stringify(value), 'utf8');
}

function shrinkLongestString(value: unknown): unknown | null {
  if (typeof value === 'string' && value.length > 160) {
    return cutText(value, Math.max(160, Math.floor(value.length * 0.7)));
  }
  if (Array.isArray(value)) {
    let longest = -1;
    let index = -1;
    value.forEach((child, i) => {
      if (typeof child === 'string' && child.length > longest) {
        longest = child.length;
        index = i;
      }
    });
    if (index >= 0 && longest > 160) {
      const next = [...value];
      next[index] = shrinkLongestString(value[index]);
      return next;
    }
    for (let i = 0; i < value.length; i += 1) {
      const next = shrinkLongestString(value[i]);
      if (next) {
        const copy = [...value];
        copy[i] = next;
        return copy;
      }
    }
    return null;
  }
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  let longestKey: string | null = null;
  let longest = 160;
  for (const [key, child] of Object.entries(record)) {
    if (typeof child === 'string' && child.length > longest) {
      longest = child.length;
      longestKey = key;
    }
  }
  if (longestKey) return { ...record, [longestKey]: shrinkLongestString(record[longestKey]) };
  for (const [key, child] of Object.entries(record)) {
    const next = shrinkLongestString(child);
    if (next) return { ...record, [key]: next };
  }
  return null;
}

/** Path to the list that costs the most bytes and can still lose an item. */
function biggestList(value: unknown, path: (string | number)[] = []): { path: (string | number)[]; bytes: number } | null {
  let best: { path: (string | number)[]; bytes: number } | null = null;
  if (Array.isArray(value)) {
    if (value.length > 1) best = { path, bytes: JSON.stringify(value).length };
    value.forEach((child, i) => {
      const hit = biggestList(child, [...path, i]);
      if (hit && (!best || hit.bytes > best.bytes)) best = hit;
    });
    return best;
  }
  if (!value || typeof value !== 'object') return null;
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    const hit = biggestList(child, [...path, key]);
    if (hit && (!best || hit.bytes > best.bytes)) best = hit;
  }
  return best;
}

function dropLastAt(value: unknown, path: (string | number)[]): unknown {
  if (path.length === 0) return (value as unknown[]).slice(0, -1);
  const [head, ...rest] = path;
  if (Array.isArray(value)) {
    const copy = [...value];
    copy[head as number] = dropLastAt(value[head as number], rest);
    return copy;
  }
  const record = value as Record<string, unknown>;
  return { ...record, [head as string]: dropLastAt(record[head as string], rest) };
}

/** Drops the last item of whichever list is biggest, so one bulky section cannot crowd out the others. */
function trimLists(value: unknown): unknown | null {
  const hit = biggestList(value);
  if (!hit) return null;
  return dropLastAt(value, hit.path);
}

/** Drop long text first, then list tails, until the envelope fits the size cap. */
export function capEnvelope<T>(value: McpEnvelope<T>): McpEnvelope<T> {
  let current = value;
  for (let i = 0; i < 48 && structuredBytes(current) > STRUCTURED_CONTENT_MAX_BYTES; i += 1) {
    const shorter = shrinkLongestString(current.data);
    if (shorter) {
      current = { ...current, data: shorter as T };
      continue;
    }
    if (current.notes.length > 1) {
      current = { ...current, notes: current.notes.slice(0, -1) };
      continue;
    }
    const next = trimLists(current.data);
    if (!next) break;
    current = { ...current, data: next as T };
  }
  return current;
}

export function okResult(summary: string, structured: McpEnvelope<unknown>): McpToolResult {
  return {
    content: [{ type: 'text', text: summary }],
    structuredContent: capEnvelope(structured),
  };
}

export function errorResult(message: string, path = '/'): McpToolResult {
  const structured = envelope({
    path,
    sources: [],
    notes: [message],
    data: {},
  });
  return {
    content: [{ type: 'text', text: message }],
    structuredContent: structured,
    isError: true,
  };
}

export function catalogUnavailableResult(): McpToolResult {
  return errorResult('Bannquet data is temporarily unavailable.');
}

export function unknownPlaceResult(kind = 'place'): McpToolResult {
  return errorResult(`No Bannquet ${kind} matched. Try search_places.`);
}

export async function runTool(fn: () => Promise<McpToolResult>): Promise<McpToolResult> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof CatalogUnavailableError) return catalogUnavailableResult();
    const message = err instanceof Error ? err.message : String(err);
    if (/catalog|DATABASE_URL|database/i.test(message)) return catalogUnavailableResult();
    return errorResult('Bannquet data is temporarily unavailable.');
  }
}
