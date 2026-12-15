'use client';

import { useEffect, useState } from 'react';
import { briefCornerForecastLine, type CornerForecastState } from '@/lib/maps/corner-forecast-line';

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
    <div
      className="pointer-events-none absolute right-2 top-12 z-10 max-w-[10.5rem] rounded bg-surface/95 px-2 py-1 text-right text-[0.65rem] leading-snug text-ink-2 shadow-sm ring-1 ring-hairline backdrop-blur-sm"
      aria-live="polite"
    >
      <p className="font-bold uppercase tracking-label text-[0.6rem] text-ink-2">NWS grid</p>
      <p className="[overflow-wrap:anywhere]">{line}</p>
    </div>
  );
}