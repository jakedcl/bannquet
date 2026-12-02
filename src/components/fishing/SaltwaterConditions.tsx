import { Card } from '@/components/hub/Card';
import { TideChart } from '@/components/fishing/TideChart';
import { TideTable, type TideRow } from '@/components/fishing/TideTable';
import { FishingMetric } from '@/components/fishing/FishingMetric';
import { FishingProvenance, FishingProvenanceFootnote } from '@/components/fishing/FishingProvenance';
import { ForecastStrip } from '@/components/ui/ForecastStrip';
import { SaltwaterPlaceSelector } from '@/components/fishing/SaltwaterPlaceSelector';
import Link from 'next/link';
import { shoreSpotsNear } from '@/lib/fishing/saltwater-nearby-shore';
import { formatEasternDay, formatEasternRange, formatEasternTime } from '@/lib/fishing/clock';
import {
  coopsWaterProvenance,
  coopsWindProvenance,
  nwsMarineProvenance,
  solunarProvenance,
  tidePredictionProvenance,
} from '@/lib/fishing/data-provenance';
import type { MarineForecast, WaterReading, WindReading } from '@/lib/fishing/marine';
import type { SkyDay } from '@/lib/fishing/sky';
import type { SaltwaterPlace } from '@/lib/fishing/tide-stations';
import type { SaltwaterStateFilter } from '@/lib/fishing/saltwater-rows';
import { nextExtreme, type TideSet } from '@/lib/fishing/tides';
import { SaltwaterHarborMeasured } from '@/components/fishing/SaltwaterHarborMeasured';
import type { HarborMetBundle, HarborWaterLevelBundle } from '@/lib/fishing/coops-ny-harbor-measured';

const UNAVAILABLE = 'Data unavailable';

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

function sensorDetail(reading: WaterReading | WindReading | null): string | null {
  if (!reading) return null;
  if (reading.milesAway != null && reading.milesAway > 0) {
    return `From ${reading.stationName}, about ${reading.milesAway} mi away`;
  }
  if (reading.stationName) return `At ${reading.stationName}`;
  return null;
}

export function SaltwaterConditions({
  station,
  tides,
  water,
  wind,
  marine,
  sky,
  now,
  coastState,
  harborMet,
  harborWaterLevel,
}: {
  station: SaltwaterPlace;
  tides: TideSet | null;
  water: WaterReading | null;
  wind: WindReading | null;
  marine: MarineForecast | null;
  sky: SkyDay;
  now: number;
  coastState: SaltwaterStateFilter;
  harborMet: HarborMetBundle | null;
  harborWaterLevel: HarborWaterLevelBundle | null;
}) {
  const next = tides ? nextExtreme(tides.extremes, now) : null;
  const nearbyShore = shoreSpotsNear(station.lat, station.lon);
  return (
    <Card title={station.label}>
      <p className="text-sm text-ink-2">{station.officialName}{station.state ? ` · ${station.state}` : ''}</p>
      <div className="space-y-4">
        <div id="conditions">
          <SaltwaterPlaceSelector current={station} coastState={coastState} />
        </div>

        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <FishingMetric
            label="Next tide (prediction)"
            value={next ? `${next.kind === 'H' ? 'High' : 'Low'} ${feet(next.feet)} ft` : tides ? 'No upcoming tide' : UNAVAILABLE}
            detail={next ? formatEasternTime(next.time) : station.officialName}
            provenance={tides ? tidePredictionProvenance(station.id, station.officialName) : null}
          />
          <FishingMetric
            label="Water temp"
            value={water ? `${water.fahrenheit.toFixed(1)} °F` : UNAVAILABLE}
            detail={sensorDetail(water)}
            provenance={water ? coopsWaterProvenance(water) : null}
          />
          <FishingMetric
            label="Wind"
            value={wind ? wind.text : UNAVAILABLE}
            detail={sensorDetail(wind)}
            provenance={wind ? coopsWindProvenance(wind) : null}
          />
          <FishingMetric
            label="Sunrise / sunset"
            value={sky.sunrise && sky.sunset ? `${formatEasternTime(sky.sunrise)} – ${formatEasternTime(sky.sunset)}` : UNAVAILABLE}
            detail={sky.moonPhase}
            provenance={solunarProvenance()}
          />
        </div>

        {harborMet && harborWaterLevel ? (
          <SaltwaterHarborMeasured met={harborMet} waterLevel={harborWaterLevel} />
        ) : null}

        {marine && marine.alerts.length > 0 ? (
          <div className="well bg-white p-3">
            <p className="mb-2 text-sm font-bold uppercase">Marine alerts</p>
            <ul className="space-y-1">
              {marine.alerts.map((alert) => (
                <li key={alert.headline} className="text-sm font-bold">{alert.event}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {tides && (tides.curve.length > 1 || tides.extremes.length > 1) ? (
          <div className="well bg-white">
            <TideChart
              curve={tides.curve}
              extremes={tides.extremes}
              now={now}
              latitude={station.lat}
              longitude={station.lon}
              stationId={station.id}
            />
          </div>
        ) : (
          <p className="text-sm font-bold">{UNAVAILABLE}</p>
        )}

        {tides ? (
          <>
            <FishingProvenance
              provenance={tidePredictionProvenance(station.id, station.officialName)}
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
          <p className="text-sm font-bold">Marine forecast unavailable</p>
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

        {nearbyShore.length > 0 ? (
          <section className="space-y-2">
            <h2 className="text-sm font-bold uppercase">Nearby shore spots</h2>
            <ul className="space-y-1 text-sm">
              {nearbyShore.map((spot) => (
                <li key={spot.slug}>
                  <Link href={`/fishing/saltwater/${spot.slug}`} className="font-bold underline">
                    {spot.name}
                  </Link>
                  <span className="text-ink-2"> · {spot.access}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <p className="text-sm text-ink-2">No mapped shore spots within range — use the coastal places table below.</p>
        )}

        <FishingProvenanceFootnote className="pt-2">
          Tide chart heights are NOAA predictions unless labeled measured above. Harbor PORTS readings use the nearest
          met or water-level station and may be miles from your tide place.
        </FishingProvenanceFootnote>
      </div>
    </Card>
  );
}