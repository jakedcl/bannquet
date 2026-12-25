import type { ReactNode } from 'react';
import Link from 'next/link';
import { Card } from '@/components/hub/Card';
import { TideChart } from '@/components/fishing/TideChart';
import { TideTable, type TideRow } from '@/components/fishing/TideTable';
import { FishingMetric } from '@/components/fishing/FishingMetric';
import { FishingProvenance, FishingProvenanceFootnote } from '@/components/fishing/FishingProvenance';
import { SaltwaterHarborMeasured } from '@/components/fishing/SaltwaterHarborMeasured';
import { ForecastStrip } from '@/components/ui/ForecastStrip';
import { formatEasternDay, formatEasternRange, formatEasternTime } from '@/lib/fishing/clock';
import {
  coopsWaterProvenance,
  coopsWindProvenance,
  nwsMarineProvenance,
  solunarProvenance,
  tidePredictionProvenance,
} from '@/lib/fishing/data-provenance';
import type { HarborMetBundle, HarborWaterLevelBundle } from '@/lib/fishing/coops-ny-harbor-measured';
import type { MarineForecast, WaterReading, WindReading } from '@/lib/fishing/marine';
import { saltwaterConditionsHref, SALTWATER_NEAR_MI } from '@/lib/fishing/saltwater-place';
import { placeFromCatalogRows } from '@/lib/fishing/saltwater-place.server';
import type { SkyDay } from '@/lib/fishing/sky';
import type { SaltwaterPlace } from '@/lib/fishing/tide-stations';
import { nextExtreme, type TideSet } from '@/lib/fishing/tides';

const NOAA_HOME = 'https://tidesandcurrents.noaa.gov/';
const NO_SENSOR = `No live sensor within ${SALTWATER_NEAR_MI} mi, or NOAA did not answer`;

function feet(value: number): string {
  return value.toFixed(1);
}

function tideRows(tides: TideSet): TideRow[] {
  return tides.extremes.map((extreme) => ({
    id: `${extreme.time}-${extreme.kind}`,
    day: formatEasternDay(extreme.time),
    time: formatEasternTime(extreme.time),
    tide: extreme.kind === 'H' ? 'High' : 'Low',
    feet: feet(extreme.feet),
    sort: extreme.time,
  }));
}

function sensorDetail(reading: WaterReading | WindReading | null): string {
  if (!reading) return NO_SENSOR;
  if (reading.milesAway != null && reading.milesAway > 0) {
    return `From ${reading.stationName}, about ${reading.milesAway} mi away`;
  }
  return `At ${reading.stationName}`;
}

function Kind({ children }: { children: string }) {
  return <span className="font-bold uppercase text-ink">{children}</span>;
}

async function stationLink(id: string, name: string): Promise<ReactNode> {
  const place = await placeFromCatalogRows(id);
  if (!place) return name;
  return <Link href={saltwaterConditionsHref(place)} className="font-bold underline">{name}</Link>;
}

function miles(value: number | null): string {
  return value != null && value > 0 ? ` (${value} mi)` : '';
}

/**
 * One station's or spot's conditions. Every value says what kind of data it is:
 * Predicted (NOAA tide predictions), Measured (a live instrument, with station and time),
 * Forecast (NWS marine), Calculated (sun and moon math).
 */
export async function SaltwaterConditions({
  subject,
  tideStation,
  tideMiles,
  tides,
  water,
  wind,
  marine,
  sky,
  now,
  harborMet,
  harborWaterLevel,
}: {
  subject: 'spot' | 'station';
  tideStation: SaltwaterPlace | null;
  tideMiles: number | null;
  tides: TideSet | null;
  water: WaterReading | null;
  wind: WindReading | null;
  marine: MarineForecast | null;
  sky: SkyDay;
  now: number;
  harborMet: HarborMetBundle | null;
  harborWaterLevel: HarborWaterLevelBundle | null;
}) {
  const next = tides ? nextExtreme(tides.extremes, now) : null;
  const harborShown = harborMet && harborWaterLevel
    && ((harborMet.milesAway ?? 0) <= SALTWATER_NEAR_MI || (harborWaterLevel.milesAway ?? 0) <= SALTWATER_NEAR_MI);

  return (
    <Card title="Conditions">
      <div className="space-y-4">
        <ul className="space-y-1 text-sm" aria-label="Where each value comes from">
          <li>
            <Kind>Predicted</Kind> tides:{' '}
            {tideStation ? (
              subject === 'spot'
                ? <>{await stationLink(tideStation.id, tideStation.officialName)}{miles(tideMiles)}</>
                : 'this station'
            ) : (
              <>— no NOAA tide station within {SALTWATER_NEAR_MI} mi. <a href={NOAA_HOME} target="_blank" rel="noopener noreferrer" className="underline">NOAA Tides &amp; Currents</a></>
            )}
          </li>
          <li>
            <Kind>Measured</Kind> water temp:{' '}
            {water ? <>{await stationLink(water.stationId, water.stationName)}{miles(water.milesAway)}</> : `— ${NO_SENSOR}`}
          </li>
          <li>
            <Kind>Measured</Kind> wind:{' '}
            {wind ? <>{await stationLink(wind.stationId, wind.stationName)}{miles(wind.milesAway)}</> : `— ${NO_SENSOR}`}
          </li>
          <li>
            <Kind>Forecast</Kind> marine: {marine ? `NWS ${marine.zoneName} zone` : '— NWS marine forecast unavailable'}
          </li>
        </ul>

        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <FishingMetric
            label="Next tide (predicted)"
            value={next ? `${next.kind === 'H' ? 'High' : 'Low'} ${feet(next.feet)} ft` : tides ? 'No upcoming tide' : '—'}
            detail={next ? formatEasternTime(next.time) : tideStation ? tideStation.officialName : 'No tide station in range'}
            provenance={tides && tideStation ? tidePredictionProvenance(tideStation.id, tideStation.officialName) : null}
          />
          <FishingMetric
            label="Water temp (measured)"
            value={water ? `${water.fahrenheit.toFixed(1)} °F` : '—'}
            detail={sensorDetail(water)}
            provenance={water ? coopsWaterProvenance(water) : null}
          />
          <FishingMetric
            label="Wind (measured)"
            value={wind ? wind.text : '—'}
            detail={sensorDetail(wind)}
            provenance={wind ? coopsWindProvenance(wind) : null}
          />
          <FishingMetric
            label="Sunrise / sunset"
            value={sky.sunrise && sky.sunset ? `${formatEasternTime(sky.sunrise)} – ${formatEasternTime(sky.sunset)}` : '—'}
            detail={sky.moonPhase}
            provenance={solunarProvenance()}
          />
        </div>

        {harborShown ? <SaltwaterHarborMeasured met={harborMet} waterLevel={harborWaterLevel} /> : null}

        {marine && marine.alerts.length > 0 ? (
          <div className="well bg-white p-3">
            <p className="mb-2 text-sm font-bold uppercase">Marine alerts (NWS)</p>
            <ul className="space-y-1">
              {marine.alerts.map((alert) => (
                <li key={alert.headline} className="text-sm font-bold">{alert.event}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {tideStation && tides && (tides.curve.length > 1 || tides.extremes.length > 1) ? (
          <div className="well bg-white">
            <TideChart
              curve={tides.curve}
              extremes={tides.extremes}
              now={now}
              latitude={tideStation.lat}
              longitude={tideStation.lon}
              stationId={tideStation.id}
            />
          </div>
        ) : (
          <p className="text-sm font-bold">— Tide chart unavailable</p>
        )}

        {tideStation && tides ? (
          <>
            <FishingProvenance
              provenance={tidePredictionProvenance(tideStation.id, tideStation.officialName)}
              className="px-1"
            />
            <TideTable rows={tideRows(tides)} />
          </>
        ) : null}

        {marine ? (
          <div className="space-y-1">
            <FishingProvenance provenance={nwsMarineProvenance(marine.zoneName)} />
            <ForecastStrip
              label={marine.zoneName}
              variant="text"
              items={marine.periods.map((period, index) => ({
                name: period.name,
                startTime: `${marine.zoneId}-${index}`,
                temperature: 0,
                shortForecast: period.text,
              }))}
            />
          </div>
        ) : (
          <p className="text-sm font-bold">— Marine forecast unavailable</p>
        )}

        <section className="space-y-2">
          <h2 className="text-sm font-bold uppercase">Best times, for fun</h2>
          <FishingProvenance provenance={solunarProvenance()} />
          {sky.periods.length === 0 ? (
            <p className="text-sm">None today.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {sky.periods.map((period) => (
                <li key={`${period.label}-${period.start}`}>
                  <span className="font-bold">{period.label}</span> {formatEasternRange(period.start, period.end)}
                </li>
              ))}
            </ul>
          )}
          <p className="text-caption text-ink-2">Moon and sun math only — not a bite forecast.</p>
        </section>

        <FishingProvenanceFootnote className="pt-2">
          Predicted tides come from NOAA&apos;s moon-and-sun model for the station, not from the weather, so a storm
          can push the real water level off them. Measured values are live instrument readings with the station and
          time shown; a sensor can be miles from the spot.
        </FishingProvenanceFootnote>
      </div>
    </Card>
  );
}
