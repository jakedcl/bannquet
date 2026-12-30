import { tool, type ToolSet } from 'ai';
import { ASK_MAX_TOOL_CALLS } from '@/lib/ask/config';
import type { McpToolResult } from '@/lib/mcp/result';
import { BANNQUET_TOOL_SPECS, type BannquetToolSpec } from '@/lib/mcp/tool-specs';

/** Tool results with a core source down get one quick retry, so a cold first fetch is not reported as missing data. */
const RETRY_TEXT = /temporarily unavailable/i;

export const ASK_TOOL_LIMIT_TEXT =
  'Tool call limit reached for this answer. Answer now from the results you already have, and say what you could not check.';

function toolPayload(result: McpToolResult) {
  return {
    summary: result.content[0]?.text ?? '',
    isError: result.isError ?? false,
    ...result.structuredContent,
  };
}

export type AskTools = {
  tools: ToolSet;
  /** Tool calls started so far in this answer, including refused ones. */
  callCount: () => number;
};

export function createAskTools(): AskTools {
  let calls = 0;

  async function run(fn: () => Promise<McpToolResult>) {
    calls += 1;
    if (calls > ASK_MAX_TOOL_CALLS) {
      return { summary: ASK_TOOL_LIMIT_TEXT, isError: true, sources: [], notes: [ASK_TOOL_LIMIT_TEXT], data: {} };
    }
    let result = await fn();
    if (result.isError && RETRY_TEXT.test(result.content[0]?.text ?? '')) {
      result = await fn();
    }
    return toolPayload(result);
  }

  const tools: ToolSet = {};
  for (const spec of BANNQUET_TOOL_SPECS as readonly BannquetToolSpec[]) {
    tools[spec.name] = tool({
      description: spec.description,
      inputSchema: spec.inputSchema,
      execute: async (input: unknown) => run(() => spec.run(input)),
    });
  }
  return { tools, callCount: () => calls };
}
