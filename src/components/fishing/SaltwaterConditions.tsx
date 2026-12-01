import { Card } from '@/components/hub/Card';
import { TideChart } from '@/components/fishing/TideChart';
import { TideTable, type TideRow } from '@/components/fishing/TideTable';
import { ForecastStrip } from '@/components/ui/ForecastStrip';
import { SaltwaterStationPicker } from '@/components/fishing/SaltwaterStationPicker';
import { formatEasternDay, formatEasternRange, formatEasternTime } from '@/lib/fishing/clock';
import type { MarineForecast, WaterReading, WindReading } from '@/lib/fishing/marine';
import type { SkyDay } from '@/lib/fishing/sky';
import { POPULAR_STATION_IDS, placeFromCatalog, type SaltwaterPlace } from '@/lib/fishing/tide-stations';
import type { SaltwaterStateFilter } from '@/lib/fishing/saltwater-rows';
import { nextExtreme, type TideSet } from '@/lib/fishing/tides';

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

const popular = POPULAR_STATION_IDS.flatMap((id) => {
  const row = placeFromCatalog(id);
  if (!row) return [];
  return [{
    id: row.id,
    name: row.label,
    state: row.state,
    slug: row.slug,
    waterTemp: row.waterTemp,
    popular: true,
  }];
});

export function SaltwaterConditions({
  station,
  tides,
  water,
  wind,
  marine,
  sky,
  now,
  coastState,
}: {
  station: SaltwaterPlace;
  tides: TideSet | null;
  water: WaterReading | null;
  wind: WindReading | null;
  marine: MarineForecast | null;
  sky: SkyDay;
  now: number;
  coastState: SaltwaterStateFilter;
}) {
  const next = tides ? nextExtreme(tides.extremes, now) : null;
  return (
    <Card title={station.label}>
      <p className="text-sm text-ink-2">{station.officialName}{station.state ? ` · ${station.state}` : ''}</p>
      <div className="space-y-4">
        <div id="conditions">
          <SaltwaterStationPicker current={station} popular={popular} coastState={coastState} />
        </div>

        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <Metric
            label="Next tide"
            value={next ? `${next.kind === 'H' ? 'High' : 'Low'} ${feet(next.feet)} ft` : tides ? 'No upcoming tide' : UNAVAILABLE}
            detail={next ? formatEasternTime(next.time) : station.officialName}
          />
          <Metric label="Water" value={water ? `${water.fahrenheit.toFixed(1)} °F` : UNAVAILABLE} detail={sensorDetail(water)} />
          <Metric label="Wind" value={wind ? wind.text : UNAVAILABLE} detail={sensorDetail(wind)} />
          <Metric
            label="Sun"
            value={sky.sunrise && sky.sunset ? `${formatEasternTime(sky.sunrise)} – ${formatEasternTime(sky.sunset)}` : UNAVAILABLE}
            detail={sky.moonPhase}
          />
        </div>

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
            />
          </div>
        ) : (
          <p className="text-sm font-bold">{UNAVAILABLE}</p>
        )}

        {tides ? <TideTable rows={tideRows(tides)} /> : null}

        {marine ? (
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
        ) : (
          <p className="text-sm font-bold">Marine forecast unavailable</p>
        )}

        <section className="space-y-2">
          <h2 className="text-sm font-bold uppercase">Best times, for fun</h2>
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
        </section>
      </div>
    </Card>
  );
}

function Metric({ label, value, detail }: { label: string; value: string; detail?: string | null }) {
  return (
    <div className="well min-w-0 bg-white px-2 py-2">
      <p className="text-xs font-bold uppercase">{label}</p>
      <p className="break-words text-sm font-bold">{value}</p>
      {detail ? <p className="break-words text-xs text-ink-2">{detail}</p> : null}
    </div>
  );
}