'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState } from 'react';
import { smallButtonClass } from '@/components/hub/Button';
import { FileInput } from '@/components/ui/FileInput';
import { NEUTRAL_PIN_COLOR } from '@/lib/maps/map';
import type { MapFeatureCollection } from '@/lib/posts';
import type { PhotoDraft, PhotosCard } from '@/lib/upload/upload-items';
import { CardShell, formatWhen } from './CardShell';

const GroupMap = dynamic(() => import('@/components/map/GroupMap'), { ssr: false });

const EMPTY: MapFeatureCollection = { type: 'FeatureCollection', features: [] };

/** Where to put the next map tap: one photo, or every photo that has no location. */
type Target = { photoKey: string } | 'missing' | null;

function placedPoints(photos: PhotoDraft[]): MapFeatureCollection {
  return {
    type: 'FeatureCollection',
    features: photos
      .filter((photo) => photo.lat != null && photo.lng != null)
      .map((photo) => ({
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [photo.lng as number, photo.lat as number] as [number, number] },
        properties: {
          kind: 'photo',
          draft: 1,
          title: photo.caption || 'Photo',
          who: '',
          date: null,
          activity: '',
          category: '',
          color: NEUTRAL_PIN_COLOR,
          trackId: '',
          href: '',
        },
      })),
  };
}

/** Open the map on the photo being moved, else on any placed photo in the card. */
function focusFor(photos: PhotoDraft[], target: Exclude<Target, null>): { lng: number; lat: number; zoom: number } | null {
  const own = target === 'missing' ? null : photos.find((photo) => photo.key === target.photoKey);
  const hit = own?.lat != null && own.lng != null ? own : photos.find((photo) => photo.lat != null && photo.lng != null);
  return hit?.lat != null && hit.lng != null ? { lng: hit.lng, lat: hit.lat, zoom: 13 } : null;
}

export function PhotosCardView({
  card,
  busy,
  onChange,
  onAddFiles,
  onSave,
  onRemove,
}: {
  card: PhotosCard;
  busy: boolean;
  onChange: (update: (card: PhotosCard) => PhotosCard) => void;
  onAddFiles: (files: File[]) => void;
  onSave: () => void;
  onRemove: () => void;
}) {
  const [target, setTarget] = useState<Target>(null);
  const saved = card.status === 'saved';
  const missing = card.photos.filter((photo) => !photo.savedId && (photo.lat == null || photo.lng == null));
  const count = card.photos.length;

  function setPhoto(key: string, patch: Partial<PhotoDraft>) {
    onChange((current) => ({
      ...current,
      photos: current.photos.map((photo) => (photo.key === key ? { ...photo, ...patch } : photo)),
    }));
  }

  function place(lng: number, lat: number) {
    if (!target) return;
    onChange((current) => ({
      ...current,
      photos: current.photos.map((photo) => {
        const hit = target === 'missing' ? photo.lat == null || photo.lng == null : photo.key === target.photoKey;
        return hit && !photo.savedId ? { ...photo, lat, lng, source: 'manual' as const } : photo;
      }),
    }));
    setTarget(null);
  }

  const title = count === 0 ? 'Photos' : `Photos (${count})`;
  const saveLabel = count === 1 ? 'Save photo' : `Save ${count} photos`;

  return (
    <CardShell card={card} icon="photo" title={title} saveLabel={saveLabel} busy={busy} onSave={onSave} onRemove={onRemove}>
      {saved ? (
        <ul className="flex flex-wrap gap-2">
          {card.created.map((item) => (
            <li key={item.id}>
              <Link href={`/photos/${item.id}`} aria-label="Open photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.thumb ?? ''} alt="" className="h-16 w-16 object-cover well" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <>
          {card.preparing > 0 ? (
            <p className="text-sm text-ink-2">
              Uploading {card.preparing} {card.preparing === 1 ? 'photo' : 'photos'}…
            </p>
          ) : null}
          <ul className="space-y-2">
            {card.photos.map((photo) => {
              const located = photo.lat != null && photo.lng != null;
              const when = formatWhen(photo.takenAt);
              return (
                <li key={photo.key} className="well flex gap-3 bg-surface p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.previewUrl} alt="" className="h-20 w-20 shrink-0 object-cover" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <input
                      aria-label="Caption"
                      placeholder="Caption (optional)"
                      maxLength={200}
                      value={photo.caption}
                      disabled={Boolean(photo.savedId)}
                      onChange={(event) => setPhoto(photo.key, { caption: event.target.value })}
                      className="w-full"
                    />
                    <p className="text-sm text-ink-2">
                      {when ?? 'No time found'}
                      {' · '}
                      {located ? (photo.source === 'exif' ? 'Location from the photo' : 'Placed on the map') : 'No location'}
                    </p>
                    {photo.savedId ? (
                      <p className="text-sm font-bold">Saved</p>
                    ) : (
                      <div className="flex flex-wrap gap-x-3">
                        <button
                          type="button"
                          className="inline-flex min-h-11 items-center text-sm font-bold uppercase underline"
                          onClick={() => setTarget({ photoKey: photo.key })}
                        >
                          {located ? 'Move' : 'Place on map'}
                        </button>
                        {located ? (
                          <button
                            type="button"
                            className="inline-flex min-h-11 items-center text-sm font-bold uppercase underline"
                            onClick={() => setPhoto(photo.key, { lat: null, lng: null, source: null })}
                          >
                            Clear location
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="inline-flex min-h-11 items-center text-sm font-bold uppercase underline"
                          onClick={() => onChange((current) => ({
                            ...current,
                            photos: current.photos.filter((item) => item.key !== photo.key),
                          }))}
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-center gap-2">
            <FileInput accept="image/*" multiple disabled={card.status === 'saving'} onChange={onAddFiles} />
            {missing.length > 1 ? (
              <button type="button" className={smallButtonClass} onClick={() => setTarget('missing')}>
                Place {missing.length} without a location
              </button>
            ) : null}
          </div>
          {target ? (
            <div className="space-y-2">
              <p className="text-sm font-bold">
                {target === 'missing' ? 'Tap the map to place those photos.' : 'Tap the map to place this photo.'}{' '}
                <button type="button" className="underline" onClick={() => setTarget(null)}>Cancel</button>
              </p>
              <div className="h-64 isolate overflow-hidden panel">
                <GroupMap
                  key={target === 'missing' ? 'missing' : target.photoKey}
                  points={placedPoints(card.photos)}
                  lines={EMPTY}
                  picking
                  focus={focusFor(card.photos, target)}
                  onPick={place}
                />
              </div>
            </div>
          ) : null}
        </>
      )}
    </CardShell>
  );
}
