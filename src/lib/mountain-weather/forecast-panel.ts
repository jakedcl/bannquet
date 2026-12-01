/**
 * Plain-language headers for NWS forecast panels: product name, office, description, issuance in ET.
 */

export type ForecastIssuedVerb = 'issued' | 'updated';

/** Issuance or update time in Eastern Time, for panel headers. */
export function formatForecastIssuedEt(at: string | null | undefined): string | null {
  if (!at) return null;
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return null;
  const sameDay =
    d.toLocaleDateString('en-US', { timeZone: 'America/New_York' }) ===
    new Date().toLocaleDateString('en-US', { timeZone: 'America/New_York' });
  return d.toLocaleString('en-US', {
    timeZone: 'America/New_York',
    ...(sameDay ? {} : { month: 'short', day: 'numeric' }),
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Honest issuance line for a forecast panel subtitle; never guesses fetch time. */
export function forecastIssuedPhrase(
  at: string | null | undefined,
  verb: ForecastIssuedVerb = 'issued',
): string {
  const time = formatForecastIssuedEt(at);
  if (!time) return 'Issue time not provided';
  return `${verb === 'updated' ? 'Updated' : 'Issued'} ${time} ET`;
}

export type ForecastPanelMeta = {
  /** Official product name from the source. */
  product: string;
  /** Issuing operator (full org name; shortened when built into a subtitle). */
  org: string;
  /** One line: prediction by forecasters or model, not a measurement. */
  description: string;
  issuedAt?: string | null;
  verb?: ForecastIssuedVerb;
  /** Optional context after the description (elevation band, map point, etc.). */
  detail?: string | null;
  /** When set, replaces the default issued/updated phrase (e.g. link-only panels). */
  issuedLine?: string;
};

export function shortForecastOrg(org: string): string {
  return org.replace(/^National Weather Service\b/, 'NWS').trim();
}

/** Cream-band subtitle under a forecast panel title bar. */
export function forecastPanelSubtitle(meta: ForecastPanelMeta): string {
  const parts = [meta.product, shortForecastOrg(meta.org), meta.description];
  if (meta.detail?.trim()) parts.push(meta.detail.trim());
  parts.push(meta.issuedLine ?? forecastIssuedPhrase(meta.issuedAt ?? null, meta.verb ?? 'issued'));
  return parts.join(' · ');
}