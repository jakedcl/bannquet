import { createMcpHandler } from 'mcp-handler';
import { registerBannquetTools } from '@/lib/mcp/server';
import {
  clientIp,
  MCP_MAX_BODY_BYTES,
  mcpDisabled,
  takeMcpToken,
} from '@/lib/mcp/rate-limit';

export const runtime = 'nodejs';
export const maxDuration = 60;
export const dynamic = 'force-dynamic';

const mcpHandler = createMcpHandler(
  (server) => {
    registerBannquetTools(server);
  },
  {
    serverInfo: { name: 'bannquet', version: '1.0.0' },
  },
);

async function guard(request: Request): Promise<Response | null> {
  if (mcpDisabled()) {
    return new Response('Not found', { status: 404 });
  }

  const limited = takeMcpToken(clientIp(request.headers));
  if (!limited.ok) {
    return new Response('Too many requests', {
      status: 429,
      headers: { 'Retry-After': String(limited.retryAfterSec) },
    });
  }

  if (request.method === 'POST') {
    const length = Number(request.headers.get('content-length') ?? '0');
    if (Number.isFinite(length) && length > MCP_MAX_BODY_BYTES) {
      return new Response('Request body too large', { status: 413 });
    }
    const clone = request.clone();
    const body = await clone.arrayBuffer();
    if (body.byteLength > MCP_MAX_BODY_BYTES) {
      return new Response('Request body too large', { status: 413 });
    }
  }

  return null;
}

export async function GET(request: Request) {
  const blocked = await guard(request);
  if (blocked) return blocked;
  return mcpHandler(request);
}

export async function POST(request: Request) {
  const blocked = await guard(request);
  if (blocked) return blocked;
  return mcpHandler(request);
}
