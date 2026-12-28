import type { ReactNode } from 'react';
import { FlatCollapsible } from '@/components/mountain-weather/FlatCollapsible';
import { AllLocationsNarrativeList } from '@/components/mountain-weather/AllLocationsSection';
import { MansfieldElevationProfileContent } from '@/components/mountain-weather/MansfieldPackSection';
import type { MansfieldPackData } from '@/lib/mountain-weather/read-mansfield-pack';
import type { readAllLocationsForPlace } from '@/lib/mountain-weather/read-place-rec';

type AllLocs = Awaited<ReturnType<typeof readAllLocationsForPlace>>;

/** Extra forecasts a few mountains have, or null. Shown under the chart's More button. */
export function forecastSummitExtras(allLocations: AllLocs | null | undefined, mansfieldPack: MansfieldPackData | null | undefined): ReactNode {
  const locations =
    allLocations?.filter((r) => r.data && r.status !== 'error' && r.status !== 'not-in-issuance' && r.status !== 'seasonal-off') ?? [];
  const profile = mansfieldPack?.profile;
  const hasProfile = Boolean(profile && profile.status !== 'error' && profile.data);
  if (locations.length === 0 && !hasProfile) return null;
  return (
    <div>
      {locations.length > 0 ? (
        <FlatCollapsible
          title="More mountain forecasts"
          subtitle={`${locations.length} location${locations.length === 1 ? '' : 's'} from the office map file`}
        >
          <div className="max-w-full overflow-x-auto">
            <AllLocationsNarrativeList results={allLocations ?? []} />
          </div>
        </FlatCollapsible>
      ) : null}
      {hasProfile ? (
        <FlatCollapsible title="Mount Mansfield elevation profile" subtitle="Temperature and wind by elevation">
          <div className="max-w-full overflow-x-auto">
            <MansfieldElevationProfileContent pack={mansfieldPack ?? null} />
          </div>
        </FlatCollapsible>
      ) : null}
    </div>
  );
}
