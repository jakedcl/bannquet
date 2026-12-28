import { cache } from 'react';
import type { MountainPlace } from '@/lib/mountain-weather/places';
import { stationsForPlace } from '@/lib/mountain-weather/place-stations';
import type { PlaceSnowData } from '@/lib/mountain-weather/snow-types';
import { readIemLsrSnow } from '@/lib/mountain-weather/readers/iem-lsr-snow';
import { readMesonetLatest } from '@/lib/mountain-weather/readers/mesonet-mwo';
import { readNerfcSnowOpsImages } from '@/lib/mountain-weather/readers/nerfc-snow-ops';
import { readNohrscNortheastImages } from '@/lib/mountain-weather/readers/nohrsc-northeast-images';
import { readNohrscStationSnowdepth } from '@/lib/mountain-weather/readers/nohrsc-station-snowdepth';
import { nohrscIdsReplacedByScan, readNrcsScanSnowDepth } from '@/lib/mountain-weather/readers/nrcs-scan';
import { readNwsEventTotalSnow } from '@/lib/mountain-weather/readers/nws-event-total-snow';
import { readOfficialMaps } from '@/lib/mountain-weather/official-maps/read-official-maps';
import { defaultOfficeForPlace } from '@/lib/mountain-weather/official-maps/wfo';
import { readNwsPnsLatest } from '@/lib/mountain-weather/readers/nws-pns-latest';
import {
  nwsWinterPageUrl,
  readWpcProbSnowImages,
  wssiUrlForOffice,
} from '@/lib/mountain-weather/readers/wpc-pwpf-snow';
import { snowMeasuredBindingsForPlace } from '@/lib/mountain-weather/snow-measured-bindings';
import { localSnowReports } from '@/lib/mountain-weather/local-snow-reports';
import { loadMountainConditionsReport } from '@/lib/mountain-weather/measured-conditions';
import { stationIdsToRead } from '@/lib/mountain-weather/place-stations';
import {
  dedupeSnowGround,
  nearbySnowSensorIds,
  snowGroundFromBindings,
  snowGroundFromLive,
  snowGroundFromNohrsc,
  snowGroundFromScan,
} from '@/lib/mountain-weather/snow-place-ground';
import { findSnowDepthStationConfig } from '@/lib/mountain-weather/snow-depth-stations';
import { snowScanStationsNearPlace, snowStakeLinksForPlace } from '@/lib/mountain-weather/snow-place-extras';

function formatEt(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    timeZone: 'America/New_York',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const PNS_MAX_AGE_MS = 4 * 24 * 60 * 60 * 1000;

function buildNohrscMeasured(
  bindings: ReturnType<typeof snowMeasuredBindingsForPlace>,
  stationMap: Map<string, { amountIn: number | null; amountDisplay: string; reportTimeUtc: string | null }>,
  skipIds: Set<string>,
  now: number,
): PlaceSnowData['measured'] {
  const staleMs = 8 * 24 * 60 * 60 * 1000;
  const out: PlaceSnowData['measured'] = [];
  for (const binding of bindings) {
    if (skipIds.has(binding.stationId)) continue;
    const row = stationMap.get(binding.stationId);
    const reportTimeUtc = row?.reportTimeUtc ?? null;
    const reportMs = reportTimeUtc ? Date.parse(reportTimeUtc) : NaN;
    const stale = !Number.isFinite(reportMs) || now - reportMs > staleMs;
    const value = stale ? null : row?.amountIn ?? null;
  const valueDisplay =
      stale
        ? 'No report in table'
        : value === null
          ? 'No report'
          : value === 0
            ? '0'
            : row?.amountDisplay ?? String(value);
    out.push({
      binding,
      reportTimeUtc: stale ? null : reportTimeUtc,
      reportTimeEt: stale ? null : formatEt(reportTimeUtc),
      value,
      valueDisplay,
      units: 'in',
      windowLabel:
        binding.element === 'snowdepth'
          ? 'total snow on the ground, not new snow'
          : 'report period as listed by NOHRSC',
      element: binding.element,
      dedupeKey: `${binding.source}:${binding.stationId}:${reportTimeUtc ?? 'na'}`,
    });
  }
  return out;
}

function filterPns(product: PlaceSnowData['pns']): PlaceSnowData['pns'] {
  if (!product?.parseReliable) return null;
  if (product.issuanceTime) {
    const age = Date.now() - Date.parse(product.issuanceTime);
    if (!Number.isFinite(age) || age > PNS_MAX_AGE_MS) return null;
  }
  return product;
}

export const readPlaceSnow = cache(async function readPlaceSnow(place: MountainPlace): Promise<PlaceSnowData> {
  const bindings = snowMeasuredBindingsForPlace(place.id);
  const stationLayout = await stationsForPlace(place);
  const skipNohrsc = nohrscIdsReplacedByScan();
  const snowBindingIds = bindings
    .map((b) => b.stationId)
    .filter((id) => findSnowDepthStationConfig(id) && !skipNohrsc.has(id));
  const liveIds = new Set([...stationIdsToRead(stationLayout), ...nearbySnowSensorIds(stationLayout), ...snowBindingIds]);

  const [
    wpc,
    nerfc,
    nohrscImgs,
    nohrscStations,
    pns,
    lsr,
    liveReport,
    mesonet,
    scanResult,
    eventTotal,
    officialForecastMaps,
  ] = await Promise.all([
    readWpcProbSnowImages(),
    readNerfcSnowOpsImages(),
    readNohrscNortheastImages(),
    readNohrscStationSnowdepth(),
    readNwsPnsLatest(place.office),
    readIemLsrSnow(place.office),
    loadMountainConditionsReport({ only: liveIds }),
    readMesonetLatest(),
    readNrcsScanSnowDepth(),
    readNwsEventTotalSnow(place.office),
    readOfficialMaps({
      snowTab: true,
      defaultOffice: defaultOfficeForPlace(place.office),
      showMaineRegional: true,
    }),
  ]);

  const scanNear = snowScanStationsNearPlace(place, scanResult.data ?? []);

  const stationMap = new Map(
    (nohrscStations.data ?? []).map((s) => [
      s.stationId,
      { amountIn: s.amountIn, amountDisplay: s.amountDisplay, reportTimeUtc: s.reportTimeUtc },
    ]),
  );
  const now = Date.now();
  const measured = buildNohrscMeasured(bindings, stationMap, skipNohrsc, now);

  const mesonetById = new Map((mesonet.data ?? []).map((s) => [s.id, s]));
  const readings: Record<string, import('@/lib/mountain-weather/measured-conditions').MeasuredStation> = {};
  for (const row of liveReport.stations) readings[row.stationId] = row;

  const [bindingGround, nohrscFallbackAll, liveGround, scanFallbackAll] = await Promise.all([
    snowGroundFromBindings(place, stationLayout, bindings, readings, skipNohrsc),
    snowGroundFromNohrsc(measured, now),
    snowGroundFromLive(place, stationLayout, readings, mesonetById),
    snowGroundFromScan(place, scanNear),
  ]);
  const nohrscFallback = nohrscFallbackAll.filter(
    (row) => !skipNohrsc.has(row.stationId) && !readings[row.stationId],
  );
  const scanFallback = scanFallbackAll.filter((row) => !readings[row.stationId]);
  const onTheGround = dedupeSnowGround([...liveGround, ...bindingGround, ...scanFallback, ...nohrscFallback]);

  return {
    office: place.office,
    wpcImages: wpc.data ?? [],
    nerfcImages: nerfc.data ?? [],
    nohrscImages: nohrscImgs.data ?? [],
    winterPageUrl: nwsWinterPageUrl(place.office),
    wssiUrl: wssiUrlForOffice(place.office),
    pns: filterPns(pns.status === 'ok' ? pns.data : null),
    lsrSnow: lsr.status === 'ok' ? localSnowReports(lsr.data ?? [], place) : [],
    measured,
    onTheGround,
    stakes: await snowStakeLinksForPlace(place.id),
    nohrscTableUrl: nohrscStations.sourceUrl,
    nohrscTableIssuedAt: nohrscStations.issuedAt,
    eventTotalSnow: eventTotal.status === 'ok' && eventTotal.data ? eventTotal.data : null,
    officialForecastMaps,
    nohrscTableOk: nohrscStations.status !== 'error' && Boolean(nohrscStations.data?.length),
    unavailable: liveReport.unavailable,
  };
});

export async function readSnowHub() {
  const [wpc, nerfc, nohrscImgs, officialForecastMaps] = await Promise.all([
    readWpcProbSnowImages(),
    readNerfcSnowOpsImages(),
    readNohrscNortheastImages(),
    readOfficialMaps({ snowHub: true, showMaineRegional: true }),
  ]);
  return {
    wpc,
    nerfc,
    nohrscImgs,
    officialForecastMaps,
    winterLinks: ['BTV', 'ALY', 'GYX', 'CAR'].map((office) => ({
      office,
      winterPageUrl: nwsWinterPageUrl(office),
      wssiUrl: wssiUrlForOffice(office),
    })),
  };
}