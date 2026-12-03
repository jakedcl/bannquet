import { readNwsStationLatest } from '@/lib/mountain-weather/readers/nws-station';
import { readMesonetLatest } from '@/lib/mountain-weather/readers/mesonet-mwo';
import { readNysMesonetLatest } from '@/lib/mountain-weather/readers/nys-mesonet';
import { ASRC_WHITEFACE_PAGE, readAsrcWhitefaceSummit } from '@/lib/mountain-weather/readers/asrc-whiteface-summit';
import { readWeatherLinkLatest, weatherLinkPageUrl } from '@/lib/mountain-weather/readers/weatherlink-embed';
import { ambientPageUrl, readAmbientPublicLatest } from '@/lib/mountain-weather/readers/ambient-public';
import { columnsFromNws, type ColumnValues } from '@/lib/mountain-weather/station-columns';
import { readCompassNeEss, type CompassNetwork } from '@/lib/mountain-weather/readers/compass-ne-ess';
import { resolveCompassTimestamp } from '@/lib/mountain-weather/parse/compass-c2c';
import { compassVisibilityMiles, compassWindMphValue, tmddAirTempFahrenheit } from '@/lib/mountain-weather/parse/compass-ess-units';
import { coopPageUrl, readCoopNetwork } from '@/lib/mountain-weather/readers/coop-observers';
import { KILLINGTON_PAGE, readKillington } from '@/lib/mountain-weather/readers/killington-report';
import { readMansfieldHyd } from '@/lib/mountain-weather/readers/btv-mansfield-hyd';
import { readNohrscStationSnowdepth } from '@/lib/mountain-weather/readers/nohrsc-station-snowdepth';
import { readNrcsScanSnowDepth } from '@/lib/mountain-weather/readers/nrcs-scan';
import { readRr2BtvMansfieldSummit } from '@/lib/mountain-weather/readers/nws-rr2-btv';
import { stationFieldTempF } from '@/lib/mountain-weather/parse/nws-station-units';
import {
  measuredFromMansfieldHyd,
  measuredFromNohrscRow,
  measuredFromScanRow,
} from '@/lib/mountain-weather/snow-depth-readings';
import { snowDepthStationConfigs } from '@/lib/mountain-weather/snow-depth-stations';
import { ambientStationConfigs, asrcStationConfigs, observerStationConfigs, roadStationConfigs, nwsStations, killingtonStationConfigs, mesonetStationConfigs, nysMesonetStationConfigs, weatherLinkStationConfigs, type NwsStation, type StationTag } from '@/lib/mountain-weather/stations';
import { notReportingReasonText, type NotReportingEntry } from '@/lib/mountain-weather/not-reporting';
import {
  observationAgeMinutes,
  stationHasPlaceholderName,
  stationMeasuredScalars,
  stationObservationStale,
} from '@/lib/mountain-weather/station-scalars';
import { fillFromStore, type StoreCandidate, type StoredReason } from '@/lib/mountain-weather/station-store-merge';
import { readStoredStationReadings } from '@/lib/mountain-weather/station-store';
import { createLoadLimit, mapPool } from '@/lib/mountain-weather/load-pool';

/**
 * How many outside reads one load runs at once, across every source. A cold load (empty caches, right after a deploy)
 * makes about 90 reads; unbounded, 20+ sockets opened in the same instant and unrelated hosts timed out together.
 * A read's 8 s fetch timeout starts only when it gets a slot, so waiting in line never counts against it.
 */
const LOAD_LIMIT = 8;
/** No one source takes more than this many of the load's slots, so a long list (NWS) cannot starve the others. */
const POOL = 4;

/** A reading older than this is dropped as "not reporting". Between the stale cutoff and this it is shown greyed out. */
const DROP_AFTER_MINUTES = 24 * 60;

/** Observers report once a day, so their report is only "old" after a day and a half. */
const OBSERVER_STALE_AFTER_MINUTES = 36 * 60;

/** Pavement readings from a state road weather station. Any part is null when the station did not send it. */
export type RoadReading = {
  pavementTempF: number | null;
  subsurfaceTempF: number | null;
  /** The station's own words for the road surface: "Dry", "Wet", "Snow"... */
  condition: string | null;
};

/** One live reading from one weather station, named for where the station is. */
export type MeasuredStation = {
  source: NwsStation['source'];
  /** A page where this station's reading can be checked, when the source has one. */
  sourceUrl?: string;
  stationId: string;
  name: string;
  tag: StationTag;
  state: string;
  elevationFt: number | null;
  observedAt: string | null;
  ageMinutes: number | null;
  /** The other table columns (humidity, pressure, soil and so on). Missing means the station did not send it. */
  columns?: ColumnValues;
  /** A once-a-day report from a volunteer observer. Not live; kept out of the headline numbers. */
  observer?: boolean;
  /** The source gives no time for the reading, so its age is unknown. Shown without an age; never in the headline numbers. */
  undated?: boolean;
  /** True when the newest report is old enough that it is not "right now". Shown greyed out and left out of the headline numbers. */
  stale: boolean;
  /** Snow depth on the ground in inches, from a snow sensor. Null when the station has none. */
  snowDepthIn?: number | null;
  /** Road weather stations only: what the sensors in and under the pavement say. */
  road?: RoadReading;
  /** Null when the station sends no temperature. */
  temperature: number | null;
  windChill: number | null;
  /** Null when the station sends a gust but no sustained wind. */
  windSpeed: number | null;
  windGust: number | null;
  /** A saved reading (the station's last good one) shown because the live load had none. Always stale; never live. */
  fromStore?: boolean;
  /** Why the saved reading is shown instead of a live one. */
  fromStoreReason?: StoredReason;
};

export type MountainConditionsReport = {
  success: boolean;
  stations: MeasuredStation[];
  /** Names of stations that did not report, so the page can say which. */
  missing: string[];
  /** The same stations, each with the reason in plain words. */
  notReporting: NotReportingEntry[];
  /** Whole sources that did not answer, such as the Mount Washington Observatory mesonet. */
  unavailable: string[];
  error?: string;
  attempted: number;
  succeeded: number;
  failed: number;
};

/**
 * Reads every station (the Stations table and Extremes), or only the ids in `only` (a place's Live tab). Both go
 * through this one function, so a station reads the same everywhere. A source with no wanted station is not fetched.
 */
export async function loadMountainConditionsReport(
  options: {
    only?: ReadonlySet<string>;
    /** Fill stations that did not report from their last saved reading (greyed, labelled). Off unless asked for. */
    storedFallback?: boolean;
  } = {},
): Promise<MountainConditionsReport> {
  const only = options.only;
  const keep = <T extends { stationId: string }>(configs: T[]): T[] => (only ? configs.filter((c) => only.has(c.stationId)) : configs);
  const wanted = keep(nwsStations());
  const nysConfigs = keep(nysMesonetStationConfigs());
  const asrcConfigs = keep(asrcStationConfigs());
  const weatherLinkConfigs = keep(weatherLinkStationConfigs());
  const killingtonConfigs = keep(killingtonStationConfigs());
  const ambientConfigs = keep(ambientStationConfigs());
  const roadConfigs = keep(roadStationConfigs());
  const mesonetConfigs = keep(mesonetStationConfigs());
  const observerConfigs = keep(observerStationConfigs());
  const snowDepthConfigs = keep(snowDepthStationConfigs());
  const wantMmnv1Rr2 = !only || only.has('MMNV1');
  const roadNetworks = [...new Set(roadConfigs.map((c) => c.network))] as CompassNetwork[];
  const observerNetworks = [...new Set(observerConfigs.map((c) => c.network))];
  // Every outside read below goes through one shared limit (see LOAD_LIMIT), and lists also through a per-source pool.
  const slot = createLoadLimit(LOAD_LIMIT);
  const each = <T, R>(items: T[], read: (item: T) => Promise<R>) =>
    mapPool(items, POOL, async (item) => [item, await slot(() => read(item))] as const);
  const [
    readings,
    mesonet,
    nysReadings,
    asrcReadings,
    weatherLinkReadings,
    ambientReadings,
    rr2Summit,
    nohrscTable,
    scanTable,
    mansfieldHyd,
    roadFeedRows,
    roadNwsFillRows,
    killington,
    observerFeedRows,
  ] = await Promise.all([
    each(wanted, (station) => readNwsStationLatest(station.stationId)),
    mesonetConfigs.length > 0 ? slot(() => readMesonetLatest()) : Promise.resolve(null),
    each(nysConfigs, (config) => readNysMesonetLatest(config.stationId)),
    each(asrcConfigs, () => readAsrcWhitefaceSummit()),
    each(weatherLinkConfigs, (config) => readWeatherLinkLatest(config.shareId)),
    each(ambientConfigs, (config) => readAmbientPublicLatest(config.slug)),
    wantMmnv1Rr2 ? slot(() => readRr2BtvMansfieldSummit()) : Promise.resolve(null),
    snowDepthConfigs.some((c) => c.source === 'NOHRSC' || c.source === 'COCORAHS')
      ? slot(() => readNohrscStationSnowdepth())
      : Promise.resolve(null),
    snowDepthConfigs.some((c) => c.source === 'NRCS') ? slot(() => readNrcsScanSnowDepth()) : Promise.resolve(null),
    snowDepthConfigs.some((c) => c.stationId === 'MANSFIELD-HYD') ? slot(() => readMansfieldHyd()) : Promise.resolve(null),
    each(roadNetworks, (network) => readCompassNeEss(network)),
    each(roadConfigs.filter((c) => c.nwsId), (c) => readNwsStationLatest(c.nwsId!)),
    killingtonConfigs.length > 0 ? slot(() => readKillington()) : Promise.resolve(null),
    each(observerNetworks, (network) => readCoopNetwork(network)),
  ]);

  const unavailable: string[] = [];
  const missing: string[] = [];
  const failures: string[] = [];
  const notReporting: NotReportingEntry[] = [];
  const stations: MeasuredStation[] = [];
  /** Stations not shown live, which a saved reading may fill. */
  const notShown: StoreCandidate[] = [];
  const notReported = (config: { name: string; stationId: string }, why: string, reason: StoredReason = 'station not reporting') => {
    missing.push(config.name);
    failures.push(`${config.name}: ${why}`);
    notReporting.push({ name: config.name, stationId: config.stationId, reason: notReportingReasonText(why) });
    notShown.push({ stationId: config.stationId, name: config.name, reason });
  };
  const sourceDown = (configs: Array<{ stationId: string; name: string }>) => {
    for (const config of configs) notShown.push({ stationId: config.stationId, name: config.name, reason: 'source did not answer' });
  };

  for (const [station, result] of readings) {
    const skip = (why: string, reason?: StoredReason) => notReported(station, why, reason);
    if (result.status !== 'ok' || !result.data) {
      skip(
        result.error ?? (result.status === 'stale' ? 'no report in the last two hours' : 'no station data'),
        result.status === 'stale' ? undefined : 'source did not answer',
      );
      continue;
    }
    if (stationHasPlaceholderName(result.data)) {
      skip('placeholder station');
      continue;
    }
    const scalars = stationMeasuredScalars(result.data);
    const stale = stationObservationStale(scalars.observedAt);
    if (stale && (scalars.ageMinutes === null || scalars.ageMinutes > DROP_AFTER_MINUTES)) {
      skip('no report in the last day');
      continue;
    }
    // A station with wind but no temperature still shows its wind; the temperature cells stay blank.
    if (scalars.tempF === null && scalars.windMph === null && scalars.gustMph === null) {
      skip('no temperature or wind');
      continue;
    }
    let temp = scalars.tempF;
    let observedAt = scalars.observedAt;
    let ageMinutes = scalars.ageMinutes;
    if (station.stationId === 'MMNV1' && rr2Summit?.status === 'ok' && rr2Summit.data?.summitTempF != null) {
      const nwsTemp = stationFieldTempF(result.data.fields, 'temperature');
      if (nwsTemp === null) {
        temp = Math.round(rr2Summit.data.summitTempF);
        if (rr2Summit.data.observedAt) {
          observedAt = rr2Summit.data.observedAt;
          ageMinutes = observationAgeMinutes(observedAt);
        }
      }
    }
    stations.push({
      source: 'NWS',
      stationId: station.stationId,
      name: station.name,
      tag: station.tag,
      state: station.state,
      elevationFt: station.elevationFt,
      observedAt,
      ageMinutes,
      stale,
      temperature: temp,
      windChill: scalars.windChillF,
      windSpeed: scalars.windMph,
      windGust: scalars.gustMph,
      columns: columnsFromNws(result.data.fields),
    });
  }

  /** Adds one reading from a non-NWS source. Old readings stay (greyed out) for a day, then drop to "not reporting". */
  type OtherReading = {
    tempF: number | null;
    windMph: number | null;
    gustMph: number | null;
    /** Snow depth in inches, from a snow sensor, when the station has one. */
    snowDepthIn?: number | null;
    road?: RoadReading;
    columns?: ColumnValues;
    /** The station's own feels-like, when it sends one. */
    feelsLikeF?: number | null;
    elevationFt: number | null;
    observedAt: string | null;
  };
  const addReading = (
    source: MeasuredStation['source'],
    config: { stationId: string; name: string; tag: StationTag; state: string; sourceUrl?: string },
    reading: OtherReading,
    staleAfterHours: number,
    options: { undated?: boolean } = {},
  ) => {
    const skip = (why: string) => notReported(config, why);
    const age = options.undated ? null : observationAgeMinutes(reading.observedAt);
    const stale = options.undated ? false : stationObservationStale(reading.observedAt, staleAfterHours);
    if (age === null && !options.undated) return skip('no readable time stamp');
    if (stale && age !== null && age > DROP_AFTER_MINUTES) return skip('no report in the last day');
    if (reading.tempF === null && reading.windMph === null && reading.gustMph === null && reading.road?.pavementTempF == null) return skip('no temperature or wind');
    const temp = reading.tempF === null ? null : Math.round(reading.tempF);
    // Only a feels-like the station itself reports. We never work one out.
    const chill = reading.feelsLikeF != null ? Math.round(reading.feelsLikeF) : null;
    stations.push({
      source,
      sourceUrl: config.sourceUrl,
      stationId: config.stationId,
      name: config.name,
      tag: config.tag,
      state: config.state,
      elevationFt: reading.elevationFt,
      observedAt: reading.observedAt,
      ageMinutes: age,
      undated: options.undated,
      stale,
      temperature: temp,
      windChill: chill,
      windSpeed: reading.windMph === null ? null : Math.round(reading.windMph),
      windGust: reading.gustMph === null ? null : Math.round(reading.gustMph),
      snowDepthIn: reading.snowDepthIn ?? null,
      road: reading.road,
      columns: reading.columns,
    });
  };

  // Mount Washington Observatory's mesonet: one request covers every station.
  const mesonetAnswered = mesonet !== null && mesonet.status !== 'error' && mesonet.data !== null;
  if (mesonet !== null && !mesonetAnswered) {
    unavailable.push('Mount Washington Observatory mesonet');
    sourceDown(mesonetConfigs);
  } else if (mesonet !== null) {
    const live = new Map((mesonet?.data ?? []).map((s) => [s.id, s]));
    for (const config of mesonetConfigs) {
      const reading = live.get(config.stationId);
      if (!reading) {
        notReported(config, 'not in the mesonet feed');
        continue;
      }
      addReading('MWO', { ...config, state: 'NH' }, reading, 0.5);
    }
  }

  // New York State Mesonet: one small request per station.
  let nysAnswered = 0;
  for (const [config, result] of nysReadings) {
    if (result.status === 'error' || !result.data) {
      if (!unavailable.includes('New York State Mesonet')) unavailable.push('New York State Mesonet');
      sourceDown([config]);
      continue;
    }
    nysAnswered += 1;
    addReading('NYSM', { ...config, state: 'NY' }, result.data, 0.5);
  }

  // Whiteface summit (UAlbany ASRC) and Saddleback (public WeatherLink pages): single stations that can simply be quiet.
  for (const [config, result] of asrcReadings) {
    if (result.status === 'error' || !result.data) {
      notReported(config, result.error ?? 'no data', 'source did not answer');
      continue;
    }
    addReading('ASRC', { ...config, sourceUrl: ASRC_WHITEFACE_PAGE }, { ...result.data, gustMph: null, elevationFt: config.elevationFt }, 0.5);
  }
  for (const [config, result] of weatherLinkReadings) {
    if (result.status === 'error' || !result.data) {
      notReported(config, result.error ?? 'no data', 'source did not answer');
      continue;
    }
    addReading('WEATHERLINK', { ...config, sourceUrl: weatherLinkPageUrl(config.shareId) }, { ...result.data, gustMph: null, elevationFt: null }, 0.5);
  }

  // Mad River Glen's three Ambient Weather stations.
  for (const [config, result] of ambientReadings) {
    if (result.status === 'error' || !result.data) {
      notReported(config, result.error ?? 'no data', 'source did not answer');
      continue;
    }
    addReading('AMBIENT', { ...config, sourceUrl: ambientPageUrl(config.slug) }, { ...result.data, elevationFt: null }, 0.5);
  }

  // State road weather stations: New England Compass is the one feed for each. For the ones we also had through NWS, NWS
  // fills only gust, humidity and wind direction (what Compass does not send), and only from a report taken within
  // 30 minutes of Compass's, so one row never mixes readings from different times.
  const roadFeeds = new Map(roadFeedRows);
  const roadNwsFills = new Map(roadNwsFillRows.map(([config, result]) => [config.stationId, result] as const));
  for (const config of roadConfigs) {
    const feed = roadFeeds.get(config.network as CompassNetwork);
    if (!feed || feed.status === 'error' || !feed.data) {
      if (!unavailable.includes('New England Compass')) unavailable.push('New England Compass');
      sourceDown([config]);
      continue;
    }
    const ess = feed.data.stations.find((s) => s.id === config.compassId);
    if (!ess) {
      notReported(config, 'not in the Compass feed');
      continue;
    }
    const ts = resolveCompassTimestamp(ess.timestampRaw, new Date(feed.data.fetchAt), feed.data.liveConfirmed);
    const observedAt = ts.instant?.toISOString() ?? null;
    let gustMph: number | null = null;
    const columns: ColumnValues = {};
    const dewF = tmddAirTempFahrenheit(ess.fields.dewPoint.raw);
    if (dewF !== null) columns.dewPoint = dewF;
    const visibility = compassVisibilityMiles(ess.fields.visibility.raw);
    if (visibility !== null) columns.visibility = Math.round(visibility * 10) / 10;
    const fill = roadNwsFills.get(config.stationId);
    if (fill?.status === 'ok' && fill.data && observedAt) {
      const nws = stationMeasuredScalars(fill.data);
      const apart = nws.observedAt ? Math.abs(Date.parse(nws.observedAt) - Date.parse(observedAt)) : Infinity;
      if (apart <= 30 * 60_000) {
        gustMph = nws.gustMph;
        const nwsColumns = columnsFromNws(fill.data.fields);
        if (nwsColumns.humidity !== undefined) columns.humidity = nwsColumns.humidity;
        if (nwsColumns.windDir !== undefined) columns.windDir = nwsColumns.windDir;
      }
    }
    addReading(
      'COMPASS',
      { ...config, sourceUrl: feed.sourceUrl },
      {
        tempF: ess.airTempF,
        windMph: compassWindMphValue(ess.fields.windSpeed.raw),
        gustMph,
        elevationFt: config.elevationFt,
        observedAt,
        columns,
        road: {
          pavementTempF: ess.pavementTempF,
          subsurfaceTempF: tmddAirTempFahrenheit(ess.fields.subsurfaceTemp.raw),
          condition: ess.roadSurfaceCond && ess.roadSurfaceCond !== 'Unknown' ? ess.roadSurfaceCond : null,
        },
      },
      1,
    );
  }

  // Killington: temperature only, with no time stamp.
  for (const config of killingtonConfigs) {
    const sensor = killington?.data?.sensors.find((s) => s.name === config.resortName);
    if (!sensor) {
      notReported(config, killington?.error ?? 'not on the resort page');
      continue;
    }
    addReading(
      'RESORT',
      { ...config, sourceUrl: KILLINGTON_PAGE },
      { tempF: sensor.tempF, windMph: null, gustMph: null, elevationFt: config.elevationFt, observedAt: null },
      0.5,
      { undated: true },
    );
  }

  // Cooperative observers: once a day, listed whether or not they have reported lately. An observer with no recent report
  // keeps its row (blank) and fills in when it reports; it is not counted as missing.
  const observerFeeds = new Map(observerFeedRows);
  for (const config of observerConfigs) {
    const report = observerFeeds.get(config.network)?.data?.find((r) => r.station === config.coopId);
    const age = report ? observationAgeMinutes(report.observedAt) : null;
    stations.push({
      source: 'OBSERVER',
      sourceUrl: coopPageUrl(config.network, config.coopId),
      stationId: config.stationId,
      name: config.name,
      tag: config.tag,
      state: config.state,
      elevationFt: config.elevationFt,
      observedAt: report?.observedAt ?? null,
      ageMinutes: age,
      observer: true,
      undated: age === null,
      // A report is old after a day and a half, since observers report once a day.
      stale: age !== null && age > OBSERVER_STALE_AFTER_MINUTES,
      temperature: null,
      windChill: null,
      windSpeed: null,
      windGust: null,
      snowDepthIn: report?.snowDepthIn ?? null,
      columns: report?.columns,
    });
  }

  const nohrscById = new Map((nohrscTable?.data ?? []).map((row) => [row.stationId, row]));
  const scanByTriplet = new Map((scanTable?.data ?? []).map((row) => [row.config.triplet, row]));
  for (const config of snowDepthConfigs) {
    const skip = (why: string, reason?: StoredReason) => notReported(config, why, reason);
    let reading: MeasuredStation;
    if (config.source === 'NRCS') {
      const hit = scanByTriplet.get(config.triplet ?? '');
      reading = measuredFromScanRow(config, hit);
    } else if (config.stationId === 'MANSFIELD-HYD') {
      if (!mansfieldHyd) {
        skip('HYD not fetched');
        continue;
      }
      reading = measuredFromMansfieldHyd(config, mansfieldHyd);
    } else if (config.source === 'NOHRSC' || config.source === 'COCORAHS') {
      if (!nohrscTable || nohrscTable.status !== 'ok') {
        if (nohrscTable && !unavailable.includes('NOHRSC')) unavailable.push('NOHRSC');
        skip(nohrscTable?.error ?? 'NOHRSC table unavailable', 'source did not answer');
        continue;
      }
      reading = measuredFromNohrscRow(config, nohrscById.get(config.stationId));
    } else {
      skip('unknown snow-depth source');
      continue;
    }
    const empty =
      reading.temperature === null &&
      reading.windSpeed === null &&
      reading.windGust === null &&
      reading.snowDepthIn == null;
    if (empty && !reading.observer) {
      skip('no snow depth or weather in the latest report');
      continue;
    }
    stations.push(reading);
  }

  const attempted =
    wanted.length +
    (mesonetAnswered ? mesonetConfigs.length : 0) +
    nysAnswered +
    asrcReadings.length +
    weatherLinkReadings.length +
    ambientReadings.length +
    killingtonConfigs.length +
    roadConfigs.length +
    observerConfigs.length +
    snowDepthConfigs.length;

  const liveCount = stations.length;
  if (options.storedFallback && notShown.length > 0) {
    const stored = await readStoredStationReadings(notShown.map((c) => c.stationId));
    const filled = fillFromStore(notShown, stored, new Set(stations.map((s) => s.stationId)));
    if (filled.length > 0) {
      stations.push(...filled);
      const filledIds = new Set(filled.map((s) => s.stationId));
      const filledNames = new Set(notShown.filter((c) => filledIds.has(c.stationId)).map((c) => c.name));
      const stillMissing = missing.filter((name) => !filledNames.has(name));
      missing.length = 0;
      missing.push(...stillMissing);
    }
  }

  if (stations.length === 0) {
    return {
      success: false,
      stations: [],
      missing,
      notReporting,
      unavailable,
      error: failures[0] ?? 'No measured station results',
      attempted,
      succeeded: 0,
      failed: failures.length,
    };
  }

  return {
    success: true,
    stations,
    missing,
    notReporting,
    unavailable,
    attempted,
    succeeded: liveCount,
    failed: failures.length,
  };
}
