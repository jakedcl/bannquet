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