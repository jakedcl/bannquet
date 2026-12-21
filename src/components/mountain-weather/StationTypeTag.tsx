import { Tag } from '@/components/hub/Button';
import { stationTypeBadgeLabel } from '@/lib/mountain-weather/station-kinds';
import type { StationTag } from '@/lib/mountain-weather/stations';

/** Shared station-type pill wherever a station row shows its placement tag. */
export function StationTypeTag({ tag, className = '' }: { tag: StationTag; className?: string }) {
  return (
    <Tag kind="outline" className={`max-w-none shrink-0 whitespace-nowrap ${className}`.trim()}>
      {stationTypeBadgeLabel(tag)}
    </Tag>
  );
}