const ALLOWED_TAGS = new Set(['p', 'br', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'a']);

/** Allow NAC forecast HTML (links, lists, emphasis) and drop scripts/handlers. */
export function sanitizeAvalancheHtml(raw: string): string {
  let html = raw
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  html = html.replace(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g, (match, slash, tagName, attrs) => {
    const tag = tagName.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return '';
    if (tag === 'a' && !slash) {
      const hrefMatch = attrs.match(/\bhref\s*=\s*("([^"]*)"|'([^']*)')/i);
      const href = hrefMatch?.[2] ?? hrefMatch?.[3] ?? '';
      if (!href || /^javascript:/i.test(href.trim())) return '';
      const safe = href.replace(/"/g, '&quot;');
      return `<a href="${safe}" target="_blank" rel="noopener noreferrer">`;
    }
    return `<${slash}${tag}>`;
  });

  return html.trim();
}