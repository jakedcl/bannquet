import { openai } from '@ai-sdk/openai';
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
  type LanguageModel,
  type UIMessage,
} from 'ai';
import {
  ASK_INSTRUCTIONS,
  ASK_MAX_BODY_BYTES,
  ASK_MAX_OUTPUT_TOKENS,
  ASK_MAX_STEPS,
  ASK_MAX_TOOL_CALLS,
  ASK_MODEL,
} from '@/lib/ask/config';
import { checkAskMessages } from '@/lib/ask/input';
import { askEnabled, askHasModelKey, clientIp, takeAskToken } from '@/lib/ask/rate-limit';
import { checkAskDailyCap, recordAskAnswer } from '@/lib/ask/spend';
import { createAskTools } from '@/lib/ask/tools';

export type AskHandleOptions = {
  model?: LanguageModel;
};

function jsonError(status: number, error: string, headers?: HeadersInit): Response {
  return Response.json({ error }, { status, headers });
}

function usageTokens(usage: {
  inputTokens?: number | { total?: number | null } | null;
  outputTokens?: number | { total?: number | null } | null;
} | undefined): { input: number; output: number } {
  const read = (value: number | { total?: number | null } | null | undefined): number => {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (value && typeof value === 'object' && typeof value.total === 'number') return value.total;
    return 0;
  };
  return { input: read(usage?.inputTokens), output: read(usage?.outputTokens) };
}

/** Tools stay on until the call budget or the step budget runs out; then the model has to answer with what it has. */
export function askStepSettings(stepNumber: number, callsSoFar: number): { toolChoice: 'none'; activeTools: [] } | undefined {
  if (callsSoFar >= ASK_MAX_TOOL_CALLS || stepNumber >= ASK_MAX_STEPS - 1) {
    return { toolChoice: 'none', activeTools: [] };
  }
  return undefined;
}

export async function handleAskRequest(request: Request, options: AskHandleOptions = {}): Promise<Response> {
  if (!askEnabled()) {
    return new Response('Not found', { status: 404 });
  }

  const limited = takeAskToken(clientIp(request.headers));
  if (!limited.ok) {
    return jsonError(429, 'Too many questions. Try again in a minute.', {
      'Retry-After': String(limited.retryAfterSec),
    });
  }

  const daily = await checkAskDailyCap();
  if (!daily.ok) {
    if (daily.reason === 'unavailable') {
      return jsonError(503, 'Ask Bannquet is unavailable right now.');
    }
    return jsonError(429, 'Ask Bannquet is paused for today.');
  }

  const length = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(length) && length > ASK_MAX_BODY_BYTES) {
    return jsonError(413, 'Request body too large');
  }

  const raw = await request.arrayBuffer();
  if (raw.byteLength > ASK_MAX_BODY_BYTES) {
    return jsonError(413, 'Request body too large');
  }

  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder().decode(raw));
  } catch {
    return jsonError(400, 'Send JSON.');
  }

  const checked = checkAskMessages((body as { messages?: unknown } | null)?.messages);
  if (!checked.ok) {
    return jsonError(checked.status, checked.error);
  }

  if (!options.model && !askHasModelKey()) {
    return jsonError(503, 'Ask Bannquet is not configured.');
  }

  const { tools, callCount } = createAskTools();
  const result = streamText({
    model: options.model ?? openai(ASK_MODEL),
    instructions: ASK_INSTRUCTIONS,
    messages: await convertToModelMessages(checked.messages as UIMessage[], {
      tools,
      ignoreIncompleteToolCalls: true,
    }),
    tools,
    stopWhen: isStepCount(ASK_MAX_STEPS),
    // The last step, or any step after the tool budget is spent, must be a written answer, never another lookup.
    prepareStep: ({ stepNumber }) => askStepSettings(stepNumber, callCount()),
    maxOutputTokens: ASK_MAX_OUTPUT_TOKENS,
    providerOptions: {
      openai: {
        reasoningEffort: 'low',
        reasoningSummary: null,
      },
    },
    onEnd: async ({ usage, toolCalls }) => {
      const tokens = usageTokens(usage);
      await recordAskAnswer({
        inputTokens: tokens.input,
        outputTokens: tokens.output,
        toolCallCount: toolCalls.length,
        model: ASK_MODEL,
      });
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
