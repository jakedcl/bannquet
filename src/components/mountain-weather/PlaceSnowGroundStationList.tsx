import { Notice } from '@/components/hub/Notice';
import { SeeMoreToggle } from '@/components/mountain-weather/SeeMoreToggle';
import {
  formatSnowAgeAgo,
  snowGroundReadingLine,
  snowRowCompactMeta,
  sortedSnowGroundReporting,
} from '@/lib/mountain-weather/snow-place-ground';
import type { SnowGroundReading } from '@/lib/mountain-weather/snow-types';
import { NOHRSC_STATION_SNOWDEPTH_DEF } from '@/lib/mountain-weather/readers/nohrsc-station-snowdepth';
import { stationPagePath } from '@/lib/mountain-weather/station-links';

const SNOW_PREVIEW = 3;

function SnowGroundRowList({ rows }: { rows: SnowGroundReading[] }) {
  return (
    <ul className="divide-y divide-hairline">
      {rows.map((row) => {
        const age = formatSnowAgeAgo(row.ageMinutes);
        const faded = row.stale ? 'opacity-60' : '';
        const titleHref = row.href ?? stationPagePath(row.stationId);
        return (
          <li key={row.dedupeKey} className="px-2.5 py-2.5 first:pt-3 last:pb-3 sm:px-3">
            <a href={titleHref} className="text-sm font-bold leading-tight underline">
              {row.name}
            </a>
            <p className="mt-0.5 text-caption leading-tight text-ink-2">{snowRowCompactMeta(row)}</p>
            <p className={`mt-1 text-base font-bold tabular-nums leading-tight ${faded}`}>{snowGroundReadingLine(row)}</p>
            {age ? <p className="mt-1 text-caption text-ink-2">{age}</p> : null}
          </li>
        );
      })}
    </ul>
  );
}

/** Flat snow-on-the-ground rows with top-3 + See more (place Snow tab and Live snow-depth subsection). */
export function PlaceSnowGroundStationList({
  rows,
  nohrscTableUrl,
  previewCount = SNOW_PREVIEW,
}: {
  rows: SnowGroundReading[];
  nohrscTableUrl?: string | null;
  previewCount?: number;
}) {
  const reporting = sortedSnowGroundReporting(rows);
  if (!reporting.length) {
    return (
      <Notice>
        No recent snow depth reports near here.{' '}
        <a href={nohrscTableUrl ?? NOHRSC_STATION_SNOWDEPTH_DEF.url} className="font-bold underline" target="_blank" rel="noopener noreferrer">
          NOHRSC table ›
        </a>
      </Notice>
    );
  }
  const preview = reporting.slice(0, previewCount);
  const rest = reporting.slice(previewCount);
  return (
    <SeeMoreToggle
      moreLabel={rest.length > 0 ? `See more snow stations (${rest.length})` : 'See more snow stations'}
      hidden={rest.length > 0 ? <SnowGroundRowList rows={rest} /> : null}
    >
      <SnowGroundRowList rows={preview} />
    </SeeMoreToggle>
  );
}

export function snowGroundRowsExcludingLivePicks(
  onTheGround: SnowGroundReading[],
  liveStationIds: Set<string>,
): SnowGroundReading[] {
  if (!onTheGround.length) return [];
  return sortedSnowGroundReporting(onTheGround).filter((row) => !liveStationIds.has(row.stationId));
}