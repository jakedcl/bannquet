'use client';

import { useEffect, useState } from 'react';
import { MapPopupCard } from '@/components/map/MapPopupCard';
import type { MapPopupModel } from '@/lib/maps/popup-model';
import {
  pointForecastErrorModel,
  pointForecastLoadingModel,
  pointForecastPopupModel,
} from '@/lib/maps/point-forecast-popup';
import type { BriefPointForecast } from '@/lib/weather-point-brief';

type PointResponse = {
  ok?: boolean;
  forecast?: BriefPointForecast;
  error?: string;
  reason?: string;
};

export function PointForecastPopup({
  lat,
  lng,
  onClose,
}: {
  lat: number;
  lng: number;
  onClose?: () => void;
}) {
  const [model, setModel] = useState<MapPopupModel>(() => pointForecastLoadingModel(lat, lng));

  useEffect(() => {
    let alive = true;
    const url = `/api/weather/point?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}`;
    void fetch(url, { credentials: 'same-origin' })
      .then(async (res) => {
        const body = (await res.json()) as PointResponse;
        if (!alive) return;
        if (res.ok && body.ok && body.forecast) {
          setModel(pointForecastPopupModel(lat, lng, body.forecast));
          return;
        }
        if (body.reason === 'marine_unsupported') {
          setModel({
            ...pointForecastErrorModel(lat, lng),
            note: 'NWS does not publish a land grid forecast for this marine grid point.',
          });
          return;
        }
        setModel(pointForecastErrorModel(lat, lng));
      })
      .catch(() => {
        if (alive) setModel(pointForecastErrorModel(lat, lng));
      });
    return () => {
      alive = false;
    };
  }, [lat, lng]);

  return <MapPopupCard model={model} onClose={onClose} />;
}