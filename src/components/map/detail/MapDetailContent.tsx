'use client';

import { useMemo, useState } from 'react';
import { MapDetailBody } from '@/components/map/detail/MapDetailBlocks';
import { shouldShowGridForecastChip } from '@/lib/maps/popup-grid-forecast-chip';
import type { PopupAt } from '@/lib/maps/popup-grid-forecast-chip';
import type { MapDetailPayload } from '@/lib/maps/map-detail-types';
import type { MapPopupModel } from '@/lib/maps/popup-model';
import { stackPopupForecastAt } from '@/lib/maps/popup-grid-forecast-chip';

function chipAtForModel(model: MapPopupModel): PopupAt | null {
  return shouldShowGridForecastChip(model) && model.at ? model.at : null;
}

export function MapDetailContent({
  payloads,
  pickedIndex = 0,
  onClose,
}: {
  payloads: readonly MapDetailPayload[];
  pickedIndex?: number;
  onClose?: () => void;
}) {
  const [picked, setPicked] = useState<MapPopupModel | null>(null);
  const stack = payloads.length > 1 ? payloads.map((row) => row.model) : null;
  const activePayload = picked
    ? payloads.find((row) => row.model === picked) ?? payloads[pickedIndex]!
    : payloads[pickedIndex] ?? payloads[0]!;
  const bodyModel = picked ?? activePayload.model;

  const forecastAt = useMemo(() => {
    if (stack && !picked) return stackPopupForecastAt(stack);
    return chipAtForModel(bodyModel);
  }, [stack, picked, bodyModel]);

  if (stack && !picked) {
    return (
      <article className="flex min-h-0 flex-col overflow-x-hidden text-ink">
        <header className="flex items-start gap-2 px-3 pb-2 pt-3">
          <div className="min-w-0 flex-1">
            <p className="text-caption font-bold uppercase tracking-label text-ink-2">Map</p>
            <h2 className="text-body font-bold leading-tight">{stack.length} features here</h2>
            <p className="mt-0.5 text-meta text-ink-2">Choose one to see details.</p>
          </div>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-m-1 flex h-11 w-11 shrink-0 items-center justify-center text-ink-2"
            >
              <span aria-hidden="true" className="text-title leading-none">×</span>
            </button>
          ) : null}
        </header>
        <ul>
          {stack.map((choice) => (
            <li key={`${choice.kindLabel}:${choice.title}`}>
              <button
                type="button"
                className="block w-full min-h-11 border-t border-hairline px-3 py-2 text-left text-meta text-ink"
                onClick={() => setPicked(choice)}
              >
                <span className="block text-caption font-bold uppercase tracking-label text-ink-2">
                  {choice.kindLabel}
                </span>
                <span className="block font-bold">{choice.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </article>
    );
  }

  return (
    <MapDetailBody
      model={bodyModel}
      forecastAt={forecastAt ?? null}
      onClose={onClose}
      pageHref={activePayload.pageHref}
    />
  );
}