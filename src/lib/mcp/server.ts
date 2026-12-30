import type { McpServer } from '@modelcontextprotocol/server';
import { BANNQUET_TOOL_SPECS, type BannquetToolSpec } from '@/lib/mcp/tool-specs';

export const MCP_TOOL_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
} as const;

export const MCP_TOOL_NAMES = BANNQUET_TOOL_SPECS.map((tool) => tool.name);

export function registerBannquetTools(server: McpServer): void {
  for (const tool of BANNQUET_TOOL_SPECS as readonly BannquetToolSpec[]) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.inputSchema,
        annotations: MCP_TOOL_ANNOTATIONS,
      },
      async (input: unknown) => tool.run(input),
    );
  }
}
