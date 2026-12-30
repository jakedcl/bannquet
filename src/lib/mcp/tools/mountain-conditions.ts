import { loadMountainConditionsReport } from '@/lib/mountain-weather/measured-conditions';
import { stationsForPlace, stationIdsToRead } from '@/lib/mountain-weather/place-stations';
import { resolveMountainPageCatalog, mountainPageCanonicalId } from '@/lib/mountains/mountain-page-catalog';
import { readNwsGridBaseline } from '@/lib/mountain-weather/readers/nws-grid-baseline';
import { readMtnPointForPlace } from '@/lib/mountain-weather/read-mtn-point';
import { readPlaceAvalanche } from '@/lib/mountain-weather/read-place-avalanche';
import { readPlaceSnow } from '@/lib/mountain-weather/read-place-snow';
import { readNbmAmounts } from '@/lib/mountain-weather/readers/nbm-amounts';
import { readPlaceSky } from '@/lib/mountain-weather/read-place-sky';
import { readPlaceGround } from '@/lib/mountain-weather/read-place-ground';
import { canonicalPlaceId, placeHref, RETIRED_PLACE_IDS } from '@/lib/mountain-weather/slugs';
import { bannquetUrl } from '@/lib/mcp/links';
import { readPlaceDiscussion } from '@/lib/mcp/discussion';
import {
  cutText,
  envelope,
  errorResult,
  okResult,
  runTool,
  sourceOf,
  unknownPlaceResult,
  updatedAgo,
  type McpSource,
  type McpToolResult,
} from '@/lib/mcp/result';
import type { MountainConditionsInput } from '@/lib/mcp/schemas';
import { rememberTtl } from '@/lib/ttl-memo';

/** NWS 12-hour forecast is 7 days: up to 14 named periods. */
export const MOUNTAIN_FORECAST_PERIODS = 14;
/** Mountain-point narratives cover the same week. */
export const MOUNTAIN_NARRATIVE_PERIODS = 14;
export const MOUNTAIN_ALERT_LIMIT = 12;
export const MOUNTAIN_SNOW_ROWS = 8;

const DEFAULT_SECTIONS = [
  'forecast',
  'mountainForecast',
  'alerts',
  'avalanche',
  'snow',
  'stations',
  'discussion',
  'modelAmounts',
  'sky',
  'drought',
] as const;

function stripPrefix(place: string): string {
  return place.replace(/^(mountain|peak):/i, '').trim();
}

function windText(speed: string | null | undefined, direction: string | null | undefined): string | null {
  const parts = [direction, speed].filter(Boolean);
  return parts.length ? parts.join(' ') : speed ?? null;
}

export async function getMountainConditions(input: MountainConditionsInput): Promise<McpToolResult> {
  return runTool(async () => {
    const raw = stripPrefix(input.place);
    const retired = RETIRED_PLACE_IDS[raw] ?? RETIRED_PLACE_IDS[canonicalPlaceId(raw)];
    if (retired && raw in RETIRED_PLACE_IDS) {
      return errorResult(
        `${raw} was retired. It now redirects to ${retired}. See ${bannquetUrl(placeHref(retired))}.`,
        placeHref(retired),
      );
    }

    const catalog = await resolveMountainPageCatalog(raw);
    if (!catalog) return unknownPlaceResult('mountain or peak');
    const canonicalId = mountainPageCanonicalId(catalog);
    const sections = new Set(input.sections ?? [...DEFAULT_SECTIONS]);
    const cacheKey = `mcp:mountain:v4:${canonicalId}:${[...sections].sort().join(',')}`;

    return rememberTtl(cacheKey, 5 * 60 * 1000, async () => {
      const notes: string[] = [];
      const sources: McpSource[] = [];
      if (catalog.isBase) notes.push(`${catalog.name} is a base area, not a summit.`);

      const jobs = {
        forecast: sections.has('forecast') || sections.has('alerts')
          ? readNwsGridBaseline(catalog, { alerts: sections.has('alerts') })
          : Promise.resolve(null),
        mountainForecast: sections.has('mountainForecast') ? readMtnPointForPlace(canonicalId) : Promise.resolve(null),
        avalanche: sections.has('avalanche') ? readPlaceAvalanche(canonicalId) : Promise.resolve(null),
        snow: sections.has('snow') ? readPlaceSnow(catalog) : Promise.resolve(null),
        stations: sections.has('stations')
          ? (async () => {
              const layout = await stationsForPlace(catalog);
              const only = new Set(stationIdsToRead(layout));
              const report = await loadMountainConditionsReport({ only, storedFallback: true });
              return { layout, report };
            })()
          : Promise.resolve(null),
        discussion: sections.has('discussion') ? readPlaceDiscussion(canonicalId, catalog.office) : Promise.resolve(null),
        modelAmounts: sections.has('modelAmounts') ? readNbmAmounts(canonicalId) : Promise.resolve(null),
        sky: sections.has('sky') ? readPlaceSky(catalog) : Promise.resolve(null),
        drought: sections.has('drought')
          ? readPlaceGround(catalog, catalog.state, catalog.sectionId)
          : Promise.resolve(null),
      };

      const settled = await Promise.allSettled([
        jobs.forecast,
        jobs.mountainForecast,
        jobs.avalanche,
        jobs.snow,
        jobs.stations,
        jobs.discussion,
        jobs.modelAmounts,
        jobs.sky,
        jobs.drought,
      ]);

      const forecastResult = settled[0].status === 'fulfilled' ? settled[0].value : null;
      const mtnResult = settled[1].status === 'fulfilled' ? settled[1].value : null;
      const avalancheResult = settled[2].status === 'fulfilled' ? settled[2].value : null;
      const snowResult = settled[3].status === 'fulfilled' ? settled[3].value : null;
      const stationsResult = settled[4].status === 'fulfilled' ? settled[4].value : null;
      const discussionResult = settled[5].status === 'fulfilled' ? settled[5].value : null;
      const modelResult = settled[6].status === 'fulfilled' ? settled[6].value : null;
      const skyResult = settled[7].status === 'fulfilled' ? settled[7].value : null;
      const droughtResult = settled[8].status === 'fulfilled' ? settled[8].value : null;

      if (sections.has('forecast') || sections.has('alerts')) {
        if (settled[0].status === 'rejected' || !forecastResult) {
          sources.push(sourceOf('National Weather Service', null, 'error'));
        } else {
          sources.push(sourceOf('National Weather Service', forecastResult.issuedAt, forecastResult.status));
        }
      }

      const data: Record<string, unknown> = {
        place: {
          id: canonicalId,
          name: catalog.name,
          state: catalog.state,
          elevationFt: catalog.elevationFt,
          lat: catalog.lat,
          lng: catalog.lng,
          isBase: catalog.isBase,
        },
      };

      if (sections.has('forecast')) {
        const forecast = forecastResult?.data;
        data.forecast = forecast
          ? {
              now: {
                temperatureF: forecast.temperature,
                conditions: forecast.conditions[0] ?? null,
                wind: windText(forecast.windSpeed, forecast.windDirection),
                windGustMph: forecast.windGust,
              },
              periods: (forecast.forecastPeriods ?? []).slice(0, MOUNTAIN_FORECAST_PERIODS).map((period) => ({
                name: period.name,
                temperatureF: period.temperature,
                wind: windText(period.windSpeed ?? null, period.windDirection ?? null),
                shortForecast: period.shortForecast ?? null,
              })),
            }
          : null;
      }

      if (sections.has('mountainForecast')) {
        if (mtnResult == null) {
          data.mountainForecast = null;
        } else {
          sources.push(sourceOf(`NWS ${mtnResult.data?.office ?? catalog.office} mountain forecast`, mtnResult.issuedAt, mtnResult.status));
          const narratives = mtnResult.data?.standard?.narratives ?? [];
          data.mountainForecast = mtnResult.data
            ? {
                pointName: mtnResult.data.pointName ?? mtnResult.data.loc,
                office: mtnResult.data.office,
                periods: narratives.slice(0, MOUNTAIN_NARRATIVE_PERIODS).map((period) => ({
                  label: period.name,
                  text: cutText(period.text, 220),
                })),
              }
            : null;
        }
      }

      if (sections.has('alerts')) {
        data.alerts = (forecastResult?.data?.hazards ?? []).slice(0, MOUNTAIN_ALERT_LIMIT).map((hazard) => ({
          event: hazard.event,
          severity: hazard.severity ?? null,
          headline: cutText(hazard.headline ?? hazard.event, 200),
          ends: null,
        }));
      }

      if (sections.has('avalanche')) {
        if (!avalancheResult) {
          data.avalanche = null;
        } else {
          data.avalanche = avalancheResult.centers.map((center) => {
            sources.push(sourceOf(center.data?.centerId ?? 'Avalanche center', center.issuedAt, center.status));
            if (center.status === 'seasonal-off' || center.data?.offSeason) {
              notes.push('Avalanche forecast is off season.');
            }
            return {
              center: center.data?.centerId ?? null,
              zoneName: center.data?.zoneName ?? null,
              dangerLabel: center.data?.dangerLabel ?? null,
              dangerLevel: center.data?.dangerLevel ?? null,
              bottomLine: cutText(center.data?.bottomLine, 400),
              publishedAt: center.data?.publishedTime ?? center.issuedAt,
              offSeason: Boolean(center.data?.offSeason || center.status === 'seasonal-off'),
              link: center.data?.link ?? center.sourceUrl,
            };
          });
        }
      }

      if (sections.has('snow')) {
        if (settled[3].status === 'rejected') sources.push(sourceOf('Snow on the ground', null, 'error'));
        const rows = (snowResult?.onTheGround ?? []).slice(0, MOUNTAIN_SNOW_ROWS).map((row) => ({
          station: row.name,
          operator: row.operator,
          fields: row.fields,
          distanceMi: row.distanceMi,
          elevationDiffFt: row.elevationDiffFt,
          observedAt: row.observedAt,
          updatedAgo: updatedAgo(row.observedAt),
          stale: row.stale,
          kind: row.kind,
        }));
        data.snow = { onTheGround: rows };
        if (snowResult) sources.push(sourceOf('Snow on the ground', snowResult.onTheGround[0]?.observedAt ?? null, 'ok'));
      }

      if (sections.has('stations')) {
        if (settled[4].status === 'rejected' || !stationsResult) {
          sources.push(sourceOf('Nearby stations', null, 'error'));
          data.stations = [];
        } else {
          const byId = new Map(stationsResult.report.stations.map((row) => [row.stationId, row]));
          const links = [
            ...stationsResult.layout.atPlace,
            stationsResult.layout.closestInElevation,
            stationsResult.layout.nearest,
            ...stationsResult.layout.observers,
            ...stationsResult.layout.snowDepthNear,
          ].filter((link): link is NonNullable<typeof link> => Boolean(link));
          const seen = new Set<string>();
          const stations = [];
          for (const link of links) {
            if (seen.has(link.station.id) || stations.length >= 6) continue;
            seen.add(link.station.id);
            const reading = byId.get(link.station.id);
            const nearest = !link.atPlace;
            stations.push({
              station: link.station.id,
              name: reading?.name ?? link.station.name,
              operator: reading?.source ?? link.station.source,
              distanceMi: link.distanceMi,
              elevationDiffFt: link.stationLowerByFt == null ? null : -link.stationLowerByFt,
              temperatureF: reading?.temperature ?? null,
              wind: reading?.windSpeed != null ? `${reading.windSpeed} mph` : null,
              snowDepthIn: reading?.snowDepthIn ?? null,
              observedAt: reading?.observedAt ?? null,
              updatedAgo: updatedAgo(reading?.observedAt),
              stale: reading?.stale ?? true,
              observer: Boolean(reading?.observer),
              nearestStation: nearest,
            });
            if (nearest) {
              notes.push(
                `${reading?.name ?? link.station.name} is the nearest station, ${link.distanceMi} mi away` +
                  (link.stationLowerByFt != null ? `, ${Math.abs(link.stationLowerByFt)} ft ${link.stationLowerByFt > 0 ? 'lower' : 'higher'}` : '') +
                  '.',
              );
            }
          }
          data.stations = stations;
          sources.push(sourceOf('Nearby stations', stationsResult.report.stations[0]?.observedAt ?? null, stationsResult.report.success ? 'ok' : 'error'));
        }
      }

      if (sections.has('discussion')) {
        if (discussionResult) {
          data.discussion = {
            afd: discussionResult.afd,
            recreation: discussionResult.recreation,
            hwo: discussionResult.hwo,
            avalancheGuidance: discussionResult.avalancheGuidance,
          };
          sources.push(...discussionResult.sources);
          notes.push(...discussionResult.notes);
        } else {
          data.discussion = null;
          sources.push(sourceOf('NWS discussion', null, 'error'));
        }
      }

      if (sections.has('modelAmounts')) {
        if (modelResult?.data) {
          sources.push(sourceOf('NWS National Blend of Models', modelResult.data.runAt, modelResult.status));
          data.modelAmounts = {
            source: 'NWS National Blend of Models',
            modeled: true,
            runAt: modelResult.data.runAt,
            snowIn: modelResult.data.snowIn.map(([startMs, hours, value]) => ({
              amount: value,
              unit: 'in',
              periodStart: new Date(startMs).toISOString(),
              periodEnd: new Date(startMs + hours * 3600_000).toISOString(),
            })),
            waterIn: modelResult.data.waterIn.map(([startMs, hours, value]) => ({
              amount: value,
              unit: 'in',
              periodStart: new Date(startMs).toISOString(),
              periodEnd: new Date(startMs + hours * 3600_000).toISOString(),
            })),
          };
          notes.push('National Blend of Models amounts are model values, not measurements.');
        } else {
          data.modelAmounts = null;
          sources.push(sourceOf('NWS National Blend of Models', modelResult?.issuedAt ?? null, modelResult?.status ?? 'error'));
          notes.push('National Blend of Models amounts are not available right now.');
        }
      }

      if (sections.has('sky')) {
        const today = skyResult?.days[0];
        data.sky = today
          ? {
              dateEt: today.dateEt,
              sunrise: today.sunEvents.find((event) => /rise/i.test(event.phen))?.display ?? null,
              sunset: today.sunEvents.find((event) => /set/i.test(event.phen))?.display ?? null,
              moonrise: today.moonEvents.find((event) => /rise/i.test(event.phen))?.display ?? null,
              moonset: today.moonEvents.find((event) => /set/i.test(event.phen))?.display ?? null,
              phase: today.curphase,
            }
          : null;
        if (skyResult) sources.push(sourceOf('US Naval Observatory', skyResult.bundle.issuedAt, skyResult.bundle.status));
      }

      if (sections.has('drought')) {
        const drought = droughtResult?.drought;
        data.drought = drought?.data
          ? {
              county: drought.data.county,
              state: drought.data.state,
              dominant: drought.data.dominant,
              mapDate: drought.data.mapDate,
            }
          : null;
        if (drought) sources.push(sourceOf('U.S. Drought Monitor', drought.issuedAt, drought.status));
      }

      const path = placeHref(canonicalId);
      const structured = envelope({ path, sources, notes: [...new Set(notes)].slice(0, 8), data });
      const temp = forecastResult?.data?.temperature;
      const summary = [
        `${catalog.name}${catalog.isBase ? ' (base area)' : ''} conditions.`,
        temp != null ? `NWS now ${temp}°F.` : 'NWS forecast unavailable.',
        structured.sources[0]?.updatedAgo ? `Forecast ${structured.sources[0].updatedAgo}.` : null,
        structured.bannquetUrl,
      ]
        .filter(Boolean)
        .join(' ');
      return okResult(summary, structured);
    });
  });
}
