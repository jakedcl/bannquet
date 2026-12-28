import { windFromDegrees } from '@/components/mountain-weather/kit';
import { windSpeedTier, type ForecastMatrixCell } from '@/lib/mountain-weather/forecast-matrix';

/** Round wind badge; the point shows which way the wind blows. */
export function WindBadge({ cell }: { cell: Pick<ForecastMatrixCell, 'windMph' | 'windDir'> }) {
  if (cell.windMph == null) return <span>—</span>;
  const from = windFromDegrees(cell.windDir);
  return (
    <svg viewBox="0 0 40 40" className="fc-wind" role="img" aria-label={`${cell.windMph} mph${cell.windDir ? ` from ${cell.windDir}` : ''}`}>
      {from !== null ? (
        <path d="M20 0.5 L26 9.5 L14 9.5 Z" className="fill-ink" transform={`rotate(${from + 180} 20 20)`} />
      ) : null}
      <circle cx="20" cy="20" r="13" className="fill-ink" />
      <text x="20" y="24.6" textAnchor="middle" fontSize="13" fontWeight="700" className={`fc-wind-${windSpeedTier(cell.windMph)}`}>
        {Math.round(cell.windMph)}
      </text>
    </svg>
  );
}
