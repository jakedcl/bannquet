import type { UIMessage } from 'ai';
import {
  ASK_MAX_CONVERSATION_CHARS,
  ASK_MAX_INPUT_CHARS,
  ASK_MAX_MESSAGES,
} from '@/lib/ask/config';

export function textFromUiMessage(message: UIMessage): string {
  return message.parts
    .filter((part): part is { type: 'text'; text: string } => part.type === 'text')
    .map((part) => part.text)
    .join('')
    .trim();
}

/**
 * The model only needs the words of earlier turns, not the tool data behind them.
 * Keep the newest text-only messages that fit the message and character limits,
 * always ending on the latest question. Used by the chat page before sending and
 * by the server, so a long chat never turns into a too-large request.
 */
export function trimAskHistory(messages: UIMessage[]): UIMessage[] {
  const textOnly: UIMessage[] = [];
  for (const message of messages) {
    if (!message || typeof message !== 'object' || !Array.isArray(message.parts)) continue;
    if (message.role !== 'user' && message.role !== 'assistant') continue;
    const text = textFromUiMessage(message);
    if (!text) continue;
    textOnly.push({ id: message.id, role: message.role, parts: [{ type: 'text', text }] } as UIMessage);
  }

  const kept: UIMessage[] = [];
  let total = 0;
  for (let i = textOnly.length - 1; i >= 0; i -= 1) {
    const message = textOnly[i];
    const length = textFromUiMessage(message).length;
    const isLatest = kept.length === 0;
    if (!isLatest && (kept.length >= ASK_MAX_MESSAGES || total + length > ASK_MAX_CONVERSATION_CHARS)) break;
    kept.unshift(message);
    total += length;
  }
  // The model expects the history to start with a question.
  while (kept.length > 1 && kept[0].role !== 'user') kept.shift();
  return kept;
}

export type AskInputCheck =
  | { ok: true; messages: UIMessage[] }
  | { ok: false; status: number; error: string };

export function checkAskMessages(value: unknown): AskInputCheck {
  if (!Array.isArray(value)) {
    return { ok: false, status: 400, error: 'Send a messages array.' };
  }
  if (value.length === 0) {
    return { ok: false, status: 400, error: 'Ask a question.' };
  }
  for (const message of value as unknown[]) {
    if (!message || typeof message !== 'object' || !Array.isArray((message as UIMessage).parts)) {
      return { ok: false, status: 400, error: 'Each message needs parts.' };
    }
  }

  const messages = trimAskHistory(value as UIMessage[]);
  const lastUser = messages[messages.length - 1];
  if (!lastUser || lastUser.role !== 'user' || !textFromUiMessage(lastUser)) {
    return { ok: false, status: 400, error: 'Ask a question.' };
  }
  if (textFromUiMessage(lastUser).length > ASK_MAX_INPUT_CHARS) {
    return {
      ok: false,
      status: 400,
      error: `Keep each question under ${ASK_MAX_INPUT_CHARS} characters.`,
    };
  }

  return { ok: true, messages };
}
