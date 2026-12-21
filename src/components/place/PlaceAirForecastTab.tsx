import {
  BaselineError,
  ForecastNowPanel,
  GridDetailsPanel,
  Next48Panel,
  SevenDayPanel,
} from '@/components/mountain-weather/BasicForecastSection';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import type { MountainWfo } from '@/lib/mountain-weather/nws-office';

export function PlaceAirForecastTab({
  baseline,
  office,
  placeElevationFt,
}: {
  baseline: SourceResult<BaselineForecast>;
  office: MountainWfo | null;
  placeElevationFt?: number | null;
}) {
  return (
    <>
      <BaselineError result={baseline} office={office ?? undefined} />
      <ForecastNowPanel
        result={baseline}
        office={office ?? undefined}
        placeElevationFt={placeElevationFt ?? null}
        defaultOpen={false}
      />
      <Next48Panel result={baseline} office={office ?? undefined} />
      <SevenDayPanel result={baseline} office={office ?? undefined} />
      <GridDetailsPanel result={baseline} office={office ?? undefined} />
    </>
  );
}