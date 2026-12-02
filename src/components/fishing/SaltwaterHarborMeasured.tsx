import { FishingMetric } from '@/components/fishing/FishingMetric';
import {
  coopsHarborMetProvenance,
  coopsWaterLevelObservedProvenance,
  coopsWaterLevelPredictedProvenance,
} from '@/lib/fishing/data-provenance';
import type { HarborMetBundle, HarborWaterLevelBundle } from '@/lib/fishing/coops-ny-harbor-measured';
import { NOT_REPORTED_LABEL } from '@/lib/fishing/coops-ny-harbor-measured';

const UNAVAILABLE = '—';

function stationDetail(name: string, milesAway: number | null): string {
  if (milesAway != null && milesAway > 0) return `${name}, about ${milesAway} mi away`;
  return name;
}

function metAsOf(bundle: HarborMetBundle): string | null {
  return (
    bundle.wind.reading?.at
    ?? bundle.airTemperature.reading?.at
    ?? bundle.barometricPressure.reading?.at
    ?? null
  );
}

export function SaltwaterHarborMeasured({
  met,
  waterLevel,
}: {
  met: HarborMetBundle;
  waterLevel: HarborWaterLevelBundle;
}) {
  if (!met.relevant && !waterLevel.relevant) return null;

  const metProv = coopsHarborMetProvenance({
    stationId: met.stationId,
    stationName: met.stationName,
    at: metAsOf(met),
    milesAway: met.milesAway,
  });

  const windValue = met.wind.notReported
    ? NOT_REPORTED_LABEL
    : met.wind.reading?.text ?? UNAVAILABLE;
  const airValue = met.airTemperature.notReported
    ? NOT_REPORTED_LABEL
    : met.airTemperature.reading != null
      ? `${met.airTemperature.reading.value.toFixed(1)} °F`
      : UNAVAILABLE;
  const pressureValue = met.barometricPressure.notReported
    ? NOT_REPORTED_LABEL
    : met.barometricPressure.reading != null
      ? `${met.barometricPressure.reading.value.toFixed(1)} mb`
      : UNAVAILABLE;

  const observedValue =
    waterLevel.observed != null ? `${waterLevel.observed.value.toFixed(2)} ft ${waterLevel.datum}` : UNAVAILABLE;
  const predictedValue =
    waterLevel.predictedFeet != null
      ? `${waterLevel.predictedFeet.toFixed(2)} ft ${waterLevel.datum}`
      : UNAVAILABLE;

  let deltaDetail: string | null = null;
  if (waterLevel.observed && waterLevel.predictedFeet != null) {
    const delta = waterLevel.observed.value - waterLevel.predictedFeet;
    const sign = delta >= 0 ? '+' : '';
    deltaDetail = `Observed minus predicted: ${sign}${delta.toFixed(2)} ft`;
  }

  return (
    <section className="space-y-2">
      <h2 className="text-sm font-bold uppercase">NY / NJ Harbor measured (PORTS)</h2>
      <p className="text-sm text-ink-2">
        Nearest NOAA PORTS station to your tide place. Values are live sensor reads, not tide-chart estimates.
      </p>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <FishingMetric
          label="Wind (measured)"
          value={windValue}
          detail={stationDetail(met.stationName, met.milesAway)}
          provenance={metProv}
        />
        <FishingMetric
          label="Air temp (measured)"
          value={airValue}
          detail={stationDetail(met.stationName, met.milesAway)}
          provenance={metProv}
        />
        <FishingMetric
          label="Barometric pressure (measured)"
          value={pressureValue}
          detail={stationDetail(met.stationName, met.milesAway)}
          provenance={metProv}
        />
        <FishingMetric
          label="Water level observed (measured)"
          value={observedValue}
          detail={stationDetail(waterLevel.stationName, waterLevel.milesAway)}
          provenance={coopsWaterLevelObservedProvenance({
            stationId: waterLevel.stationId,
            stationName: waterLevel.stationName,
            at: waterLevel.observed?.at ?? null,
            milesAway: waterLevel.milesAway,
            datum: waterLevel.datum,
          })}
        />
      </div>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        <FishingMetric
          label="Water level predicted at same time"
          value={predictedValue}
          detail={deltaDetail}
          provenance={coopsWaterLevelPredictedProvenance(waterLevel.stationId, waterLevel.stationName)}
        />
      </div>
    </section>
  );
}