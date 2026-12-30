import { nearestCatalogStationFromDb } from '@/lib/catalog/load-nearest-points';
import { easternMonthDay, loadDailyMedians } from '@/lib/fishing/daily-stats';
import { withVerdicts } from '@/lib/fishing/flow-verdict';
import { parseGaugeNumber, usgsReadingStatus, type GaugeView } from '@/lib/fishing/readings';
import { loadGaugeSite, loadMountainGauges } from '@/lib/fishing/usgs';
import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import { loadSlimCatalog } from '@/lib/mcp/catalog-slim';
import { bannquetUrl } from '@/lib/mcp/links';
import {
  envelope,
  errorResult,
  okResult,
  runTool,
  sourceOf,
  updatedAgo,
  type McpToolResult,
} from '@/lib/mcp/result';
import type { RiverGaugeInput } from '@/lib/mcp/schemas';
import { rememberTtl } from '@/lib/ttl-memo';
import { queryCatalog } from '@/lib/catalog/query';
import type { CatalogItem } from '@/lib/catalog/types';

function siteFromHref(href: string): string | null {
  const match = href.match(/\/fishing\/(\d+)/);
  return match?.[1] ?? null;
}

function asItem(row: Awaited<ReturnType<typeof loadSlimCatalog>>[number]): CatalogItem {
  return {
    id: row.id,
    slug: row.slug,
    kind: row.kind,
    name: row.name,
    region: null,
    state: row.state,
    lat: row.lat,
    lng: row.lng,
    elevationFt: row.elevationFt,
    tags: [],
    href: row.href,
    mapHref: null,
    sourceId: row.sourceId,
    where: null,
    meta: {},
    searchText: row.searchText,
  };
}

async function withGaugeVerdict(gauge: GaugeView, now: number): Promise<GaugeView> {
  try {
    const { month, day } = easternMonthDay(now);
    const medians = await loadDailyMedians([gauge.site], month, day);
    return withVerdicts([gauge], medians)[0] ?? gauge;
  } catch {
    return withVerdicts([gauge], {})[0] ?? gauge;
  }
}

export function riverGaugeSummary(gauge: {
  name: string;
  flowCfs: number | null;
  flowNote: string | null;
  updatedAgo: string | null;
  verdict: string | null;
  bannquetUrl: string;
}): string {
  const flow = gauge.flowCfs != null ? `${gauge.flowCfs} cfs` : gauge.flowNote ?? 'no flow reading';
  const verdict = gauge.verdict
    ? `Flow verdict: ${gauge.verdict}.`
    : 'No flow verdict: Bannquet has no daily median to compare this gauge with.';
  return `${gauge.name}: ${flow}${gauge.updatedAgo ? `, ${gauge.updatedAgo}` : ''}. ${verdict} USGS. ${gauge.bannquetUrl}`;
}

function gaugePayload(gauge: GaugeView, now: number) {
  return {
    site: gauge.site,
    name: gauge.name,
    state: gauge.state,
    flowCfs: gauge.flowState === 'value' ? parseGaugeNumber(gauge.flow) : null,
    heightFt: gauge.heightState === 'value' ? parseGaugeNumber(gauge.height) : null,
    waterTempF: parseGaugeNumber(gauge.temp),
    trend: gauge.trend,
    verdict: gauge.verdict ? `${gauge.verdict} (Calculated)` : null,
    flowNote: gauge.flowNote,
    flowState: gauge.flowState,
    observedAt: gauge.updatedAt,
    updatedAgo: updatedAgo(gauge.updatedAt, now),
    status: gauge.status,
    usgsUrl: gauge.usgsHref,
    bannquetUrl: bannquetUrl(`/fishing/${gauge.site}`),
  };
}

async function loadOne(site: string, now: number): Promise<GaugeView | null> {
  return rememberTtl(`mcp:gauge:v2:${site}`, 15 * 60 * 1000, async () => {
    const gauge = await loadGaugeSite(site, now);
    if (!gauge) return null;
    return withGaugeVerdict(gauge, now);
  });
}

export async function getRiverGauge(input: RiverGaugeInput): Promise<McpToolResult> {
  return runTool(async () => {
    const now = Date.now();
    const sites: string[] = [];
    const notes: string[] = [];

    if (input.site) {
      sites.push(input.site);
    } else if (input.query) {
      const slim = (await loadSlimCatalog()).filter((row) => row.kind === 'river_gauge');
      const matches = queryCatalog(slim.map(asItem), { q: input.query, kinds: ['river_gauge'], limit: 3 });
      for (const match of matches) {
        const site = match.sourceId && /^\d+$/.test(match.sourceId) ? match.sourceId : siteFromHref(match.href);
        if (site) sites.push(site);
      }
      if (sites.length === 0) {
        const gauges = await loadMountainGauges();
        const needle = input.query.toLowerCase();
        for (const gauge of gauges) {
          if (gauge.name.toLowerCase().includes(needle) || gauge.site === input.query) sites.push(gauge.site);
          if (sites.length >= 3) break;
        }
      }
    } else if (input.lat != null && input.lng != null) {
      const nearest = await nearestCatalogStationFromDb('river_gauge', input.lat, input.lng);
      let site = nearest ? siteFromHref(nearest.href) : null;
      if (!site) {
        const slim = (await loadSlimCatalog()).filter(
          (row) => row.kind === 'river_gauge' && row.lat != null && row.lng != null,
        );
        const hit = slim
          .map((row) => ({
            row,
            miles: milesBetween(input.lat!, input.lng!, row.lat!, row.lng!),
          }))
          .filter((row) => row.miles <= 15)
          .sort((a, b) => a.miles - b.miles)[0];
        site = hit
          ? hit.row.sourceId && /^\d+$/.test(hit.row.sourceId)
            ? hit.row.sourceId
            : siteFromHref(hit.row.href)
          : null;
      }
      if (!site) {
        return errorResult('No river gauge within 15 mi of that point. Try search_places.');
      }
      sites.push(site);
    }

    if (sites.length === 0) return errorResult('No river gauge matched. Try search_places.');

    const gauges = [];
    for (const site of sites.slice(0, 3)) {
      const gauge = await loadOne(site, now);
      if (gauge) gauges.push(gaugePayload(gauge, now));
    }
    if (gauges.length === 0) return errorResult('Gauge not found. Try search_places.');

    const first = gauges[0]!;
    const structured = envelope({
      path: `/fishing/${first.site}`,
      sources: [sourceOf('USGS Water Data', first.observedAt, usgsReadingStatus(first.observedAt, now))],
      notes,
      data: { gauges },
    });
    return okResult(riverGaugeSummary(first), structured);
  });
}
