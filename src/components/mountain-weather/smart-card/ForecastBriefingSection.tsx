import { ForecastKeyMessagesStrip } from '@/components/mountain-weather/smart-card/ForecastKeyMessagesStrip';
import { ForecastSummitSection } from '@/components/mountain-weather/smart-card/ForecastSummitSection';
import type { OfficeBulletinBundle } from '@/lib/mountain-weather/read-office-bulletins';
import type { readAllLocationsForPlace, readRecForPlace } from '@/lib/mountain-weather/read-place-rec';
import type { readMtnPointForPlace } from '@/lib/mountain-weather/read-mtn-point';
import type { readMansfieldPack } from '@/lib/mountain-weather/read-mansfield-pack';

type RecList = Awaited<ReturnType<typeof readRecForPlace>>;
type AllLocs = Awaited<ReturnType<typeof readAllLocationsForPlace>>;
type MtnPoint = Awaited<ReturnType<typeof readMtnPointForPlace>>;
type Mansfield = Awaited<ReturnType<typeof readMansfieldPack>>;

/** Forecaster's briefing stack: key messages, REC, peak hourly, more REC, Mansfield profile. */
export function ForecastBriefingSection({
  placeName,
  placeElevationFt,
  bulletins,
  rec,
  allLocationsFiltered,
  mtnPoint,
  mansfieldPack,
}: {
  placeName: string;
  placeElevationFt?: number | null;
  bulletins: OfficeBulletinBundle | null | undefined;
  rec: RecList | null | undefined;
  allLocationsFiltered: AllLocs | null | undefined;
  mtnPoint: MtnPoint | null | undefined;
  mansfieldPack: Mansfield | null | undefined;
}) {
  return (
    <section id="briefing" className="panel scroll-mt-20">
      <header className="border-b border-hairline px-2.5 py-2 sm:px-3 sm:py-2.5">
        <h2 className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">Forecaster&apos;s briefing</h2>
      </header>
      <ForecastKeyMessagesStrip bulletins={bulletins} />
      <ForecastSummitSection
        placeName={placeName}
        placeElevationFt={placeElevationFt}
        rec={rec}
        allLocationsFiltered={allLocationsFiltered}
        mtnPoint={mtnPoint}
        mansfieldPack={mansfieldPack}
      />
    </section>
  );
}