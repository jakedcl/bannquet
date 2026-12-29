import {
  pageSourceBriefName,
  dedupePageSourceRowsForTags,
  pageSourceLiveStripRows,
  pageSourceRowState,
  pageSourceRowsForTabs,
  pageSourceTagAge,
  pageSourceTagDotClass,
} from '@/lib/mountain-weather/page-source-display';
import type { PageSourceRow } from '@/lib/mountain-weather/page-sources';

function Tag({ row }: { row: PageSourceRow }) {
  const state = pageSourceRowState(row);
  const age = pageSourceTagAge(row, state);
  return (
    <span className="inline-flex items-center gap-1">
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${pageSourceTagDotClass(state)}`} aria-hidden="true" />
      <span>
        {pageSourceBriefName(row)}
        {age ? ` · ${age}` : ''}
      </span>
    </span>
  );
}

export function PlaceSectionSourceTags({
  rows,
  variant = 'forecast',
}: {
  rows: PageSourceRow[];
  variant: 'forecast' | 'live' | 'snow' | 'matrix';
}) {
  let list: PageSourceRow[];
  if (variant === 'forecast') {
    list = pageSourceRowsForTabs(rows, ['forecast']);
  } else if (variant === 'snow') {
    list = pageSourceRowsForTabs(rows, ['snow']);
  } else if (variant === 'live') {
    list = pageSourceLiveStripRows(rows);
  } else {
    list = rows.filter((row) => (row.key === 'grid' || row.key === 'nbm' || row.key === 'mtn') && row.status !== 'empty');
  }
  list = dedupePageSourceRowsForTags(list);
  if (list.length === 0) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-caption text-ink-2">
      {list.map((row, i) => (
        <span key={row.key}>
          {i > 0 ? <span aria-hidden="true"> · </span> : null}
          <Tag row={row} />
        </span>
      ))}
    </p>
  );
}