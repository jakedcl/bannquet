import assert from 'node:assert/strict';
import test from 'node:test';
import { POST } from '@/app/api/mcp/route';
import { resetMcpRateLimit } from '@/lib/mcp/rate-limit';
import { MCP_TOOL_NAMES } from '@/lib/mcp/server';

async function rpc(body: unknown, ip = '198.51.100.20') {
  resetMcpRateLimit();
  const request = new Request('http://localhost:3000/api/mcp', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      'x-forwarded-for': ip,
    },
    body: JSON.stringify(body),
  });
  return POST(request);
}

test('initialize and tools/list return the read-only Bannquet tools', async () => {
  const init = await rpc({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'bannquet-test', version: '1.0.0' },
    },
  });
  assert.equal(init.status, 200);

  const listed = await rpc({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
  assert.equal(listed.status, 200);
  const text = await listed.text();
  const payload = text.includes('data:')
    ? JSON.parse(text.split('data:').pop()!.trim())
    : JSON.parse(text);
  const tools = payload.result?.tools ?? [];
  assert.equal(tools.length, MCP_TOOL_NAMES.length);
  for (const name of MCP_TOOL_NAMES) {
    const tool = tools.find((row: { name: string }) => row.name === name);
    assert.ok(tool, name);
    assert.equal(tool.annotations?.readOnlyHint, true);
  }
});

test('POST body over 16 KB is rejected before tools run', async () => {
  resetMcpRateLimit();
  const request = new Request('http://localhost:3000/api/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.21' },
    body: 'x'.repeat(16 * 1024 + 10),
  });
  const response = await POST(request);
  assert.equal(response.status, 413);
});
