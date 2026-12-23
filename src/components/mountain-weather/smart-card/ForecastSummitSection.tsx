import type { ReactNode } from 'react';
import { FlatCollapsible } from '@/components/mountain-weather/FlatCollapsible';
import { AllLocationsNarrativeList } from '@/components/mountain-weather/AllLocationsSection';
import { MansfieldElevationProfileContent } from '@/components/mountain-weather/MansfieldPackSection';
import { MountainForecastNarratives } from '@/components/mountain-weather/MountainForecastSection';
import { RecWrittenForecastFlat } from '@/components/mountain-weather/RecForecastSection';
import type { MansfieldPackData } from '@/lib/mountain-weather/read-mansfield-pack';
import type { readAllLocationsForPlace, readRecForPlace } from '@/lib/mountain-weather/read-place-rec';
import type { readMtnPointForPlace } from '@/lib/mountain-weather/read-mtn-point';
import { placeHasSummitForecast, recSummitResults } from '@/lib/mountain-weather/forecast-summit-available';

type RecList = Awaited<ReturnType<typeof readRecForPlace>>;
type AllLocs = Awaited<ReturnType<typeof readAllLocationsForPlace>>;
type MtnPoint = Awaited<ReturnType<typeof readMtnPointForPlace>>;

export function ForecastSummitSection({
  placeName,
  placeElevationFt,
  rec,
  allLocationsFiltered,
  mtnPoint,
  mansfieldPack,
}: {
  placeName: string;
  placeElevationFt?: number | null;
  rec: RecList | null | undefined;
  allLocationsFiltered: AllLocs | null | undefined;
  mtnPoint: MtnPoint | null | undefined;
  mansfieldPack: MansfieldPackData | null | undefined;
}) {
  if (!placeHasSummitForecast(rec, allLocationsFiltered, mtnPoint, mansfieldPack, placeElevationFt)) {
    return null;
  }

  const recFlat = recSummitResults(rec, placeElevationFt);
  const mtnHasNarratives =
    Boolean(mtnPoint?.data && mtnPoint.status !== 'error' && (mtnPoint.data.standard?.narratives?.length ?? 0) > 0);
  const allOk =
    allLocationsFiltered?.filter(
      (r) => r.data && r.status !== 'error' && r.status !== 'not-in-issuance' && r.status !== 'seasonal-off',
    ) ?? [];
  const mansfieldOk =
    mansfieldPack?.profile && mansfieldPack.profile.status !== 'error' && Boolean(mansfieldPack.profile.data);

  return (
    <div className="divide-y divide-hairline">
      {mtnHasNarratives && mtnPoint ? (
        <MountainForecastNarratives result={mtnPoint} placeName={placeName} />
      ) : recFlat.length > 0 ? (
        <RecWrittenForecastFlat results={recFlat} />
      ) : null}
      {allOk.length > 0 ? (
        <SummitDrawer
          title="More REC locations"
          subtitle={`${allOk.length} location${allOk.length === 1 ? '' : 's'} from the office map file`}
        >
          <AllLocationsNarrativeList results={allLocationsFiltered ?? []} />
        </SummitDrawer>
      ) : null}
      {mansfieldOk ? (
        <SummitDrawer title="Mount Mansfield elevation profile" subtitle="Temperature and wind by elevation">
          <MansfieldElevationProfileContent pack={mansfieldPack ?? null} />
        </SummitDrawer>
      ) : null}
    </div>
  );
}

function SummitDrawer({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <FlatCollapsible title={title} subtitle={subtitle} defaultOpen={false}>
      <div className="-mx-0.5 max-w-full overflow-x-auto">{children}</div>
    </FlatCollapsible>
  );
}