import { afdKeyMessagesBody, stripAfdKeyMessagesDateline } from '@/lib/mountain-weather/afd-key-messages';
import { readAfdForOffice } from '@/lib/mountain-weather/readers/nws-afd';
import { readAvgForPlace } from '@/lib/mountain-weather/read-place-avg';
import { readRecForPlace } from '@/lib/mountain-weather/read-place-rec';
import type { MountainWfo } from '@/lib/mountain-weather/nws-office';
import { ghwoUrl } from '@/lib/mountain-weather/nws-office';
import { readHwoForOffice } from '@/lib/mcp/hwo';
import { cutText, sourceOf, type McpSource } from '@/lib/mcp/result';
import { rememberTtl } from '@/lib/ttl-memo';

export type DiscussionBundle = {
  afd: {
    office: string;
    issuedAt: string | null;
    text: string | null;
    link: string;
  } | null;
  recreation: { office: string; title: string | null; text: string | null; issuedAt: string | null } | null;
  hwo: { office: string; text: string | null; issuedAt: string | null; link: string } | null;
  avalancheGuidance: {
    office: string;
    point: string;
    issuedAt: string | null;
    seasonalOff: boolean;
    text: string | null;
  } | null;
  sources: McpSource[];
  notes: string[];
};

function discussionText(product: { sections: { key: string; title: string; body: string }[]; rawText: string } | null): string | null {
  if (!product) return null;
  const key = afdKeyMessagesBody(product as import('@/lib/mountain-weather/bulletin-types').NwsTextProduct);
  const discussion = product.sections.find((section) => /discussion/i.test(section.title) || section.key === 'discussion');
  const parts = [
    key ? stripAfdKeyMessagesDateline(key) : null,
    discussion?.body ?? null,
  ].filter(Boolean);
  return cutText(parts.join(' ') || product.rawText, 400);
}

export async function readPlaceDiscussion(placeId: string, office: MountainWfo): Promise<DiscussionBundle> {
  return rememberTtl(`mcp:discussion:v3:${placeId}:${office}`, 30 * 60 * 1000, async () => {
    const notes: string[] = [];
    const sources: McpSource[] = [];
    const [afd, rec, hwo, avg] = await Promise.allSettled([
      readAfdForOffice(office),
      readRecForPlace(placeId),
      readHwoForOffice(office),
      readAvgForPlace(placeId),
    ]);

    let afdOut: DiscussionBundle['afd'] = null;
    if (afd.status === 'fulfilled') {
      sources.push(sourceOf(`NWS ${office} Area Forecast Discussion`, afd.value.issuedAt, afd.value.status));
      afdOut = {
        office,
        issuedAt: afd.value.issuedAt,
        text: discussionText(afd.value.data),
        link: afd.value.sourceUrl,
      };
      if (!afdOut.text) notes.push('The Area Forecast Discussion had no usable text.');
    } else {
      sources.push(sourceOf(`NWS ${office} Area Forecast Discussion`, null, 'error'));
    }

    let recreation: DiscussionBundle['recreation'] = null;
    if (rec.status === 'fulfilled' && rec.value && rec.value.length > 0) {
      const first = rec.value[0]!;
      sources.push(sourceOf(`NWS ${first.data?.office ?? office} recreation forecast`, first.issuedAt, first.status));
      const text = first.data?.section.periods.map((period) => `${period.name}: ${period.text}`).join(' ') ?? null;
      recreation = {
        office: first.data?.office ?? office,
        title: first.data?.matchedSectionTitle ?? null,
        text: cutText(text, 400),
        issuedAt: first.issuedAt,
      };
    } else if (rec.status === 'fulfilled' && rec.value == null) {
      notes.push('This place has no recreation forecast binding.');
    } else if (rec.status === 'rejected') {
      sources.push(sourceOf('NWS recreation forecast', null, 'error'));
    }

    let hwoOut: DiscussionBundle['hwo'] = null;
    if (hwo.status === 'fulfilled') {
      sources.push(sourceOf(`NWS ${office} Hazardous Weather Outlook`, hwo.value.issuedAt, hwo.value.status));
      const text = hwo.value.data?.sections.map((section) => section.body).join(' ') ?? hwo.value.data?.rawText ?? null;
      hwoOut = {
        office,
        text: cutText(text, 400),
        issuedAt: hwo.value.issuedAt,
        link: hwo.value.sourceUrl || ghwoUrl(office),
      };
      if (!hwoOut.text) notes.push('The Hazardous Weather Outlook had no usable text.');
    } else {
      sources.push(sourceOf(`NWS ${office} Hazardous Weather Outlook`, null, 'error'));
    }

    let avalancheGuidance: DiscussionBundle['avalancheGuidance'] = null;
    if (avg.status === 'fulfilled' && avg.value && avg.value.length > 0) {
      const first = avg.value[0]!;
      sources.push(sourceOf(`NWS ${first.data?.office ?? office} avalanche weather guidance`, first.issuedAt, first.status));
      const grid = first.data?.point.grids[0];
      const gridText = grid
        ? [grid.dateHeading, ...grid.rows.slice(0, 4).map((row) => `${row.label}: ${row.values.filter((cell) => cell != null).slice(0, 4).join(', ')}`)]
            .filter(Boolean)
            .join('. ')
        : first.data?.seasonalMessage ?? null;
      avalancheGuidance = {
        office: first.data?.office ?? office,
        point: first.data?.pointMatch ?? '',
        issuedAt: first.issuedAt,
        seasonalOff: first.status === 'seasonal-off',
        text: cutText(gridText, 400),
      };
    } else if (avg.status === 'fulfilled' && avg.value == null) {
      notes.push('This place has no avalanche weather guidance.');
    } else if (avg.status === 'rejected') {
      sources.push(sourceOf('NWS avalanche weather guidance', null, 'error'));
    }

    return { afd: afdOut, recreation, hwo: hwoOut, avalancheGuidance, sources, notes };
  });
}
