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
  if (value.length > ASK_MAX_MESSAGES) {
    return { ok: false, status: 400, error: `Keep the chat to ${ASK_MAX_MESSAGES} messages.` };
  }

  const messages = value as UIMessage[];
  let total = 0;
  for (const message of messages) {
    if (!message || typeof message !== 'object' || !Array.isArray(message.parts)) {
      return { ok: false, status: 400, error: 'Each message needs parts.' };
    }
    const text = textFromUiMessage(message);
    if (message.role === 'user' && text.length > ASK_MAX_INPUT_CHARS) {
      return {
        ok: false,
        status: 400,
        error: `Keep each question under ${ASK_MAX_INPUT_CHARS} characters.`,
      };
    }
    total += text.length;
  }
  if (total > ASK_MAX_CONVERSATION_CHARS) {
    return { ok: false, status: 400, error: 'This chat is too long. Start a new question.' };
  }

  const lastUser = [...messages].reverse().find((message) => message.role === 'user');
  if (!lastUser || !textFromUiMessage(lastUser)) {
    return { ok: false, status: 400, error: 'Ask a question.' };
  }

  return { ok: true, messages };
}
