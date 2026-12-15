'use client';

import { useEffect, useState } from 'react';
import { briefCornerForecastLine, type CornerForecastState } from '@/lib/maps/corner-forecast-line';

/**
 * Brief NWS grid forecast in the popup card's own row (in document flow, never overlays links or source).
 */
export function MapPopupCornerForecast({ lat, lng }: { lat: number; lng: number }) {
  const [state, setState] = useState<CornerForecastState>(() => ({ kind: 'loading' }));

  useEffect(() => {
    let alive = true;
    const url = `/api/weather/point?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}`;
    void fetch(url, { credentials: 'same-origin' })
      .then(async (res) => {
        const body = (await res.json()) as {
          ok?: boolean;
          forecast?: Parameters<typeof briefCornerForecastLine>[0];
          reason?: string;
        };
        if (!alive) return;
        if (res.ok && body.ok && body.forecast) {
          setState({ kind: 'ok', line: briefCornerForecastLine(body.forecast) });
          return;
        }
        setState({
          kind: 'error',
          line:
            body.reason === 'marine_unsupported'
              ? 'Grid forecast not available here (NWS marine grid).'
              : 'Forecast unavailable',
        });
      })
      .catch(() => {
        if (alive) setState({ kind: 'error', line: 'Forecast unavailable' });
      });
    return () => {
      alive = false;
    };
  }, [lat, lng]);

  const line =
    state.kind === 'loading' ? 'Loading grid forecast…' : state.line;

  return (
    <div className="border-t border-hairline px-3 py-2" aria-live="polite">
      <div className="ml-auto w-fit max-w-full rounded bg-surface-gray px-2 py-1 text-right text-caption leading-snug text-ink-2 ring-1 ring-hairline">
        <p className="font-bold uppercase tracking-label text-ink-2">NWS grid</p>
        <p className="[overflow-wrap:anywhere]">{line}</p>
      </div>
    </div>
  );
}