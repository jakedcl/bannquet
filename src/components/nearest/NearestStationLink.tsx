import Link from 'next/link';
import {
  formatNearestStationLine,
  nearestStationLabel,
  type NearestStationMatch,
} from '@/lib/catalog/nearest-station';

export function NearestStationLink({
  match,
  className = 'text-sm',
}: {
  match: NearestStationMatch | null | undefined;
  className?: string;
}) {
  if (!match) return null;
  const prefix = `${nearestStationLabel(match.kind)}: `;
  const title = formatNearestStationLine(match);
  return (
    <p className={className}>
      {prefix}
      <Link href={match.href} className="font-bold underline">
        {match.name}
      </Link>
      {` (${match.miles} mi)`}
      <span className="sr-only">{title}</span>
    </p>
  );
}