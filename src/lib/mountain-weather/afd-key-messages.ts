import { reflowProductText } from '@/lib/mountain-weather/format-display';
import type { DiscussionSection, NwsTextProduct } from '@/lib/mountain-weather/bulletin-types';

/** The `.KEY MESSAGES...` dot section from an NWS AFD, when present. */
export function afdKeyMessagesSection(product: NwsTextProduct | null | undefined): DiscussionSection | null {
  if (!product?.sections?.length) return null;
  return (
    product.sections.find(
      (s) => s.key === 'key_messages' || /key\s*messages/i.test(s.title.replace(/^\./, '')),
    ) ?? null
  );
}

export function afdKeyMessagesBody(product: NwsTextProduct | null | undefined): string | null {
  const section = afdKeyMessagesSection(product);
  const body = section?.body?.trim();
  return body ? body : null;
}

/** Drop repeated NWS "As of … EST …" datelines inside Key Messages. */
export function stripAfdKeyMessagesDateline(body: string): string {
  return body
    .replace(/^(?:As of\s+[\d:]+\s*(?:AM|PM)\s+EST[^\n]*\n?)+/gim, '')
    .replace(/\n(?:As of\s+[\d:]+\s*(?:AM|PM)\s+EST[^\n]*\n?)+/gim, '\n')
    .trim();
}

/** Scannable bullets/paragraphs for the heads-up strip. */
export function afdKeyMessagesDisplayLines(body: string): string[] {
  const cleaned = stripAfdKeyMessagesDateline(body).replace(/\r\n/g, '\n');
  const numbered = cleaned.split(/\n(?=\d+[.)]\s)/).map((c) => c.trim()).filter(Boolean);
  if (numbered.length > 1) {
    return numbered.map((block) => reflowProductText(block).join(' ').trim()).filter(Boolean);
  }
  return reflowProductText(cleaned);
}