import type { AvalancheProductBundle } from '@/lib/mountain-weather/avalanche-types';
import type { PlaceAvalancheData } from '@/lib/mountain-weather/read-place-avalanche';
import type { SourceResult } from '@/lib/mountain-weather/source-types';

const DANGER_RATING_NAMES = ['', 'Low', 'Moderate', 'Considerable', 'High', 'Extreme'] as const;

/** Official NAC v2 query URL (zone_id is the map-layer feature id, not the bulletin product id). */
export function avalancheProductQueryUrl(centerId: string, zoneId: number): string {
  const params = new URLSearchParams({
    type: 'forecast',
    center_id: centerId,
    zone_id: String(zoneId),
  });
  return `https://api.avalanche.org/v2/public/product?${params}`;
}

export function avalancheHasProse(bundle: AvalancheProductBundle): boolean {
  return Boolean(bundle.bottomLine?.trim() || bundle.hazardDiscussion?.trim());
}

const TEASER_MAX_CHARS = 180;

function isWelcomeTeaserSentence(sentence: string): boolean {
  return /^welcome\b/i.test(sentence.trim());
}

/** Program intros and web pointers — not the current conditions teaser. */
function isBoilerplateTeaserSentence(sentence: string): boolean {
  const s = sentence.trim().toLowerCase();
  if (/\bpilot(ing)?\b/.test(s)) return true;
  if (/\bdecaf center\b/.test(s)) return true;
  if (/\bvisit (our |the )?website\b/.test(s)) return true;
  if (/\bcome back often\b/.test(s)) return true;
  if (/\bparticipat(e|ing) in the process\b/.test(s)) return true;
  if (/\bsubmitting your snow and avalanche observations\b/.test(s)) return true;
  return false;
}

function isSkippedTeaserSentence(sentence: string): boolean {
  return (
    isWelcomeTeaserSentence(sentence) ||
    isBoilerplateTeaserSentence(sentence) ||
    sentence.length > TEASER_MAX_CHARS
  );
}

/** First paragraph or sentence for the snow card; remainder belongs under Forecast discussion. */
export function avalancheBottomLineTeaser(text: string | null | undefined): {
  teaser: string | null;
  remainder: string | null;
} {
  if (!text?.trim()) return { teaser: null, remainder: null };
  const normalized = text.trim();
  const paragraphs = normalized.split(/\n\s*\n+/);
  if (paragraphs.length > 1) {
    const firstPara = paragraphs[0]!.trim();
    if (isWelcomeTeaserSentence(firstPara) || firstPara.length > TEASER_MAX_CHARS) {
      return { teaser: null, remainder: normalized };
    }
    const remainder = paragraphs.slice(1).join('\n\n').trim();
    return { teaser: firstPara, remainder: remainder || null };
  }
  const sentences = normalized.match(/[^.!?]+[.!?]+(?:\s+|$)/g);
  if (sentences && sentences.length > 1) {
    const discussion: string[] = [];
    let teaser: string | null = null;
    for (const raw of sentences) {
      const sentence = raw.trim();
      if (!teaser && !isSkippedTeaserSentence(sentence)) {
        teaser = sentence;
      } else {
        discussion.push(sentence);
      }
    }
    if (teaser || discussion.length > 0) {
      return { teaser, remainder: discussion.join(' ').trim() || null };
    }
  }
  if (normalized.length > TEASER_MAX_CHARS || isWelcomeTeaserSentence(normalized)) {
    return { teaser: null, remainder: normalized };
  }
  return { teaser: normalized, remainder: null };
}

function avalancheProseSentences(text: string): string[] {
  const normalized = text.trim();
  if (!normalized) return [];
  const paragraphs = normalized.split(/\n\s*\n+/);
  const out: string[] = [];
  for (const para of paragraphs) {
    const sents = para.match(/[^.!?]+[.!?]+(?:\s+|$)/g);
    if (sents) out.push(...sents.map((s) => s.trim()));
    else out.push(para.trim());
  }
  return out;
}

function removeTeaserOnce(text: string, teaser: string): string {
  const idx = text.indexOf(teaser);
  if (idx < 0) return text.trim();
  const before = text.slice(0, idx).trim();
  const after = text.slice(idx + teaser.length).trim();
  return [before, after].filter(Boolean).join('\n\n').trim();
}

/** Snow card teaser vs collapsed forecast discussion (bottom line, then hazard discussion). */
export function avalancheSnowProseSplit(bundle: AvalancheProductBundle): {
  teaser: string | null;
  discussion: string | null;
} {
  const bl = bundle.bottomLine?.trim() ?? '';
  const hd = bundle.hazardDiscussion?.trim() ?? '';
  const blSents = avalancheProseSentences(bl);
  const hdSents = avalancheProseSentences(hd);
  const ordered = isGeneralAvalancheInformation(bundle)
    ? [...hdSents, ...blSents]
    : [...blSents, ...hdSents];

  let teaser: string | null = null;
  for (const sentence of ordered) {
    if (!isSkippedTeaserSentence(sentence)) {
      teaser = sentence;
      break;
    }
  }

  const parts: string[] = [];
  if (bl) {
    const trimmed = teaser ? removeTeaserOnce(bl, teaser) : bl;
    if (trimmed) parts.push(trimmed);
  }
  if (hd) {
    const trimmed = teaser ? removeTeaserOnce(hd, teaser) : hd;
    if (trimmed) parts.push(trimmed);
  }
  const discussion = parts.length > 0 ? parts.join('\n\n') : null;
  return { teaser, discussion };
}

/** Collapsed forecast discussion body (welcome copy and prose not shown in the teaser). */
export function avalancheForecastDiscussionText(bundle: AvalancheProductBundle): string | null {
  return avalancheSnowProseSplit(bundle).discussion;
}

/** Summary bulletins and other “no rating” products with forecaster text. */
export function isGeneralAvalancheInformation(bundle: AvalancheProductBundle): boolean {
  if (bundle.productType === 'summary') return avalancheHasProse(bundle);
  if (bundle.dangerLevel === -1 || bundle.dangerLevel === null) return avalancheHasProse(bundle);
  return false;
}

export function hasRatedDanger(bundle: AvalancheProductBundle): boolean {
  return bundle.dangerBands.some((b) => typeof b.dangerLevel === 'number' && b.dangerLevel > 0);
}

/** True when the bulletin’s `expires_time` (or map-layer `end_date`) is in the past. */
export function avalancheProductIsExpired(
  bundle: AvalancheProductBundle,
  now = Date.now(),
): boolean {
  const expires = bundle.expiresTime ? Date.parse(bundle.expiresTime) : NaN;
  if (Number.isFinite(expires)) return expires < now;
  const end = bundle.mapLayer.endDate ? Date.parse(bundle.mapLayer.endDate) : NaN;
  if (Number.isFinite(end)) return end < now;
  return false;
}

/**
 * Reader status for a fetched product: active until `expires_time`, then stale.
 * Without an expiry, fall back to issued-time cadence (2× expected interval).
 */
export function avalancheProductSourceStatus(
  bundle: AvalancheProductBundle,
  expectedEveryHours: number,
  now = Date.now(),
): 'ok' | 'stale' {
  const expires = bundle.expiresTime ? Date.parse(bundle.expiresTime) : NaN;
  if (Number.isFinite(expires)) {
    return expires < now ? 'stale' : 'ok';
  }
  if (!bundle.publishedTime) return 'ok';
  const issued = new Date(bundle.publishedTime).getTime();
  if (Number.isNaN(issued)) return 'ok';
  const ageHours = (now - issued) / (1000 * 60 * 60);
  return ageHours > expectedEveryHours * 2 ? 'stale' : 'ok';
}

export function avalancheCenterHeadline(
  status: SourceResult<AvalancheProductBundle>['status'],
  bundle: AvalancheProductBundle | null,
): string {
  if (status === 'error') return 'Unavailable';
  if (status === 'stale') return 'Expired forecast';
  if (!bundle) return 'No data';
  if (isGeneralAvalancheInformation(bundle)) return 'General avalanche information';
  if (bundle.offSeason) return 'Not issued / off-season';
  const level = avalancheMaxDangerLevel(bundle);
  if (level > 0 && level < DANGER_RATING_NAMES.length) return `${DANGER_RATING_NAMES[level]} danger (${level} of 5)`;
  return 'Active forecast';
}

export function avalancheMaxDangerLevel(bundle: AvalancheProductBundle): number {
  let max = typeof bundle.dangerLevel === 'number' && bundle.dangerLevel > 0 ? bundle.dangerLevel : 0;
  for (const band of bundle.dangerBands) {
    if (band.validDay === 'tomorrow') continue;
    if (typeof band.dangerLevel === 'number' && band.dangerLevel > max) max = band.dangerLevel;
  }
  return max;
}

/**
 * Slim hub alerts strip: only avalanche warnings and High/Extreme danger (not routine
 * summary bulletins or Low/Moderate daily forecasts).
 */
export function avalancheStripWorthy(
  status: SourceResult<AvalancheProductBundle>['status'],
  bundle: AvalancheProductBundle | null,
  now = Date.now(),
): boolean {
  if (!bundle || status === 'error' || status === 'stale') return false;
  if (avalancheProductIsExpired(bundle, now)) return false;
  if (bundle.warningProduct != null) return true;
  return avalancheMaxDangerLevel(bundle) >= 4;
}

/** Snow tab header line: rated danger, “General bulletin”, or nothing — never long prose. */
export function avalancheSnowHeaderBadge(
  data: PlaceAvalancheData | null,
): { label: string; href: string | null; dangerLevel: number | null } | null {
  if (!data) return null;
  let topRated: { level: number; href: string | null } | null = null;
  let generalHref: string | null = null;
  for (const center of data.centers) {
    if (center.status === 'error' || !center.data) continue;
    const bundle = center.data;
    const max = avalancheMaxDangerLevel(bundle);
    if (max > 0) {
      const href = center.sourceUrl ?? bundle.link ?? null;
      if (!topRated || max > topRated.level) topRated = { level: max, href };
    } else if (isGeneralAvalancheInformation(bundle)) {
      generalHref = center.sourceUrl ?? bundle.link ?? null;
    }
  }
  if (topRated && topRated.level > 0 && topRated.level < DANGER_RATING_NAMES.length) {
    return { label: DANGER_RATING_NAMES[topRated.level], href: topRated.href, dangerLevel: topRated.level };
  }
  if (generalHref) return { label: 'General bulletin', href: generalHref, dangerLevel: null };
  return null;
}

/** True when this place is bound to an official NAC avalanche forecast center (MWAC or NY DEC / NYSAC). */
export function placeHasAvalancheForecastTab(data: PlaceAvalancheData | null): boolean {
  if (!data?.binding.centers.length) return false;
  return data.binding.centers.some((id) => id === 'MWAC' || id === 'NYSAC');
}

export function avalancheBulletinIsLive(
  status: SourceResult<AvalancheProductBundle>['status'],
  bundle: AvalancheProductBundle | null,
): boolean {
  if (!bundle || status === 'error') return false;
  if (status === 'stale') return false;
  if (status === 'ok') {
    if (avalancheProductIsExpired(bundle)) return false;
    if (isGeneralAvalancheInformation(bundle)) return avalancheHasProse(bundle);
    return !bundle.offSeason && (hasRatedDanger(bundle) || avalancheHasProse(bundle));
  }
  return false;
}

/** 2 current bulletin, 1 could not be read (so nobody can say it is quiet), 0 nothing issued or expired. */
function avalancheUrgency(center: SourceResult<AvalancheProductBundle>): number {
  if (avalancheBulletinIsLive(center.status, center.data)) return 2;
  if (center.status === 'error' || !center.data) return 1;
  return center.data.warningProduct != null && !avalancheProductIsExpired(center.data) ? 2 : 0;
}

/**
 * Centers for the Alerts tab, most urgent first: current bulletins (warnings, then highest danger), centers that
 * did not load, then quiet ones. `leads` puts the section above every weather alert; only a quiet region does not.
 */
export function rankAvalancheCenters(centers: SourceResult<AvalancheProductBundle>[]): {
  centers: SourceResult<AvalancheProductBundle>[];
  leads: boolean;
} {
  const rank = (center: SourceResult<AvalancheProductBundle>) => [
    avalancheUrgency(center),
    center.data?.warningProduct != null ? 1 : 0,
    center.data ? avalancheMaxDangerLevel(center.data) : 0,
  ];
  const sorted = [...centers].sort((a, b) => {
    const [ra, rb] = [rank(a), rank(b)];
    return rb[0] - ra[0] || rb[1] - ra[1] || rb[2] - ra[2];
  });
  return { centers: sorted, leads: centers.some((center) => avalancheUrgency(center) > 0) };
}
