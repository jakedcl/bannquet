'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState } from 'react';
import { smallButtonClass } from '@/components/hub/Button';
import { PhotoFields } from '@/components/posts/PhotoFields';
import { NEUTRAL_PIN_COLOR } from '@/lib/maps/map';
import { PIN_KINDS, PIN_KIND_LABELS, isPinKind } from '@/lib/pin-kinds';
import type { MapFeatureCollection } from '@/lib/posts';
import type { PinCard } from '@/lib/upload/upload-items';
import { CardShell, Field } from './CardShell';

const GroupMap = dynamic(() => import('@/components/map/GroupMap'), { ssr: false });

const EMPTY: MapFeatureCollection = { type: 'FeatureCollection', features: [] };

function pointOf(card: PinCard): MapFeatureCollection {
  if (!card.point) return EMPTY;
  return {
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [card.point.lng, card.point.lat] },
      properties: {
        kind: 'pin',
        draft: 1,
        title: card.title || 'Pin',
        who: '',
        date: null,
        activity: '',
        category: '',
        color: NEUTRAL_PIN_COLOR,
        trackId: '',
        href: '',
      },
    }],
  };
}

export function PinCardView({
  card,
  busy,
  photoSpot,
  onChange,
  onSave,
  onRemove,
}: {
  card: PinCard;
  busy: boolean;
  /** A located photo elsewhere on the page, offered as the pin's spot. */
  photoSpot: { lat: number; lng: number } | null;
  onChange: (update: (card: PinCard) => PinCard) => void;
  onSave: () => void;
  onRemove: () => void;
}) {
  const [locateError, setLocateError] = useState<string | null>(null);
  const [focus] = useState(card.point ? { ...card.point, zoom: 12 } : null);
  const saved = card.status === 'saved';
  const created = card.created[0];
  const set = (patch: Partial<PinCard>) => onChange((current) => ({ ...current, ...patch }));
  const ownPhotoSpot = card.photos.find((photo) => photo.lat != null && photo.lng != null);
  const spot = ownPhotoSpot ? { lat: ownPhotoSpot.lat as number, lng: ownPhotoSpot.lng as number } : photoSpot;

  return (
    <CardShell
      card={card}
      icon="pin"
      title={card.title.trim() || 'Pin'}
      saveLabel="Drop pin"
      busy={busy}
      onSave={onSave}
      onRemove={onRemove}
    >
      {saved ? (
        created ? (
          <p className="text-sm">
            Pin saved. <Link href={`/pins/${created.id}`} className="font-bold underline">Open it</Link>
          </p>
        ) : null
      ) : (
        <>
          <Field label="Name">
            <input maxLength={120} value={card.title} onChange={(event) => set({ title: event.target.value })} className="w-full" />
          </Field>
          <Field label="Category">
            <select
              value={card.pinKind}
              onChange={(event) => { if (isPinKind(event.target.value)) set({ pinKind: event.target.value }); }}
              className="w-full"
            >
              {PIN_KINDS.map((kind) => (
                <option key={kind} value={kind}>{PIN_KIND_LABELS[kind]}</option>
              ))}
            </select>
          </Field>
          <Field label="Note">
            <textarea rows={3} maxLength={2000} value={card.note} onChange={(event) => set({ note: event.target.value })} className="w-full" />
          </Field>
          <div className="space-y-2">
            <p className="text-sm font-bold">Where</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={smallButtonClass}
                onClick={() => {
                  if (!navigator.geolocation) {
                    setLocateError('This browser cannot read your location.');
                    return;
                  }
                  navigator.geolocation.getCurrentPosition(
                    (position) => {
                      setLocateError(null);
                      set({ point: { lat: position.coords.latitude, lng: position.coords.longitude } });
                    },
                    () => setLocateError('Could not read your location. Tap the map instead.'),
                    { enableHighAccuracy: true, timeout: 10000 },
                  );
                }}
              >
                Use current location
              </button>
              {spot ? (
                <button type="button" className={smallButtonClass} onClick={() => set({ point: spot })}>
                  Use a photo&apos;s location
                </button>
              ) : null}
            </div>
            <p className="text-sm text-ink-2">
              {card.point ? `Pin at ${card.point.lat.toFixed(5)}, ${card.point.lng.toFixed(5)}` : 'Tap the map to place it.'}
            </p>
            {locateError ? <p className="text-sm font-bold text-danger">{locateError}</p> : null}
            <div className="h-64 isolate overflow-hidden panel">
              <GroupMap points={pointOf(card)} lines={EMPTY} picking focus={focus} onPick={(lng, lat) => set({ point: { lat, lng } })} />
            </div>
          </div>
          <PhotoFields
            photos={card.photos}
            onChange={(photos) => onChange((current) => {
              const hit = photos.find((photo) => photo.lat != null && photo.lng != null);
              const point = current.point ?? (hit ? { lat: hit.lat as number, lng: hit.lng as number } : null);
              return { ...current, photos, point };
            })}
            onBusy={(photosBusy) => set({ photosBusy })}
            showLocation={false}
          />
        </>
      )}
    </CardShell>
  );
}
