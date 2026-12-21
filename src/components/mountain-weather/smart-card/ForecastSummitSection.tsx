import type { ReactNode } from 'react';
import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { AllLocationsNarrativeList } from '@/components/mountain-weather/AllLocationsSection';
import { MansfieldElevationProfileContent } from '@/components/mountain-weather/MansfieldPackSection';
import { MountainForecastTables } from '@/components/mountain-weather/MountainForecastSection';
import { RecWrittenForecastFlat } from '@/components/mountain-weather/RecForecastSection';
import type { MansfieldPackData } from '@/lib/mountain-weather/read-mansfield-pack';
import type { readAllLocationsForPlace, readRecForPlace } from '@/lib/mountain-weather/read-place-rec';
import type { readMtnPointForPlace } from '@/lib/mountain-weather/read-mtn-point';
import { placeHasSummitForecast, recSummitResults } from '@/lib/mountain-weather/forecast-summit-available';
import { buildMtnDisplay } from '@/lib/mountain-weather/mtn-display';
import { tidyLabel } from '@/lib/mountain-weather/format-display';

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
  const mtnOk = mtnPoint?.data && mtnPoint.status !== 'error';
  const allOk =
    allLocationsFiltered?.filter(
      (r) => r.data && r.status !== 'error' && r.status !== 'not-in-issuance' && r.status !== 'seasonal-off',
    ) ?? [];
  const mansfieldOk =
    mansfieldPack?.profile && mansfieldPack.profile.status !== 'error' && Boolean(mansfieldPack.profile.data);

  let mtnSubtitle: string | undefined;
  if (mtnOk && mtnPoint?.data) {
    const { meta } = buildMtnDisplay(mtnPoint.data);
    const elev = meta.nwsElevationFt !== null ? `${meta.nwsElevationFt.toLocaleString('en-US')} ft` : null;
    mtnSubtitle = [tidyLabel(mtnPoint.data.loc), elev].filter(Boolean).join(' · ') || undefined;
  }

  return (
    <div className="border-t border-hairline">
      {recFlat.length > 0 ? <RecWrittenForecastFlat results={recFlat} /> : null}
      {mtnOk && mtnPoint ? (
        <SummitDrawer title={`Peak hourly forecast · ${placeName}`} subtitle={mtnSubtitle}>
          <MountainForecastTables result={mtnPoint} placeName={placeName} />
        </SummitDrawer>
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
    <div className="border-t border-hairline px-2.5 py-1.5 sm:px-3">
      <CollapsibleSection title={title} subtitle={subtitle} defaultOpen={false}>
        {children}
      </CollapsibleSection>
    </div>
  );
}