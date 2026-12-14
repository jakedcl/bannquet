'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { SummitPrompts } from '@/components/peaks/SummitPrompts';
import { HideEndsToggle } from '@/components/routes/HideEndsToggle';
import { FileInput } from '@/components/ui/FileInput';
import { ACTIVITIES, ACTIVITY_META, isActivity, mapColorForActivity } from '@/lib/activities';
import { formatFeetGain, formatMiles } from '@/lib/gpx';
import type { MapFeatureCollection } from '@/lib/posts';
import type { RouteCard } from '@/lib/upload/upload-items';
import { CardShell, Field, formatWhen } from './CardShell';

const GroupMap = dynamic(() => import('@/components/map/GroupMap'), { ssr: false });

const EMPTY: MapFeatureCollection = { type: 'FeatureCollection', features: [] };

function lineOf(card: RouteCard): MapFeatureCollection {
  if (!card.track) return EMPTY;
  return {
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: card.track.points.map((point) => [point.lng, point.lat] as [number, number]) },
      properties: { color: mapColorForActivity(card.activity) },
    }],
  };
}

/** Middle of the line's box, so the preview opens on the whole route. */
function focusOf(card: RouteCard): { lng: number; lat: number; zoom: number } | null {
  const points = card.track?.points ?? [];
  if (points.length === 0) return null;
  let [south, north, west, east] = [90, -90, 180, -180];
  for (const point of points) {
    south = Math.min(south, point.lat);
    north = Math.max(north, point.lat);
    west = Math.min(west, point.lng);
    east = Math.max(east, point.lng);
  }
  const span = Math.max(north - south, (east - west) * 0.7);
  const zoom = Math.max(8, Math.min(14, Math.floor(Math.log2(360 / Math.max(span, 0.001))) - 2));
  return { lng: (west + east) / 2, lat: (south + north) / 2, zoom };
}

export function RouteCardView({
  card,
  busy,
  onChange,
  onFile,
  onSave,
  onRemove,
}: {
  card: RouteCard;
  busy: boolean;
  onChange: (update: (card: RouteCard) => RouteCard) => void;
  onFile: (file: File) => void;
  onSave: () => void;
  onRemove: () => void;
}) {
  const saved = card.status === 'saved';
  const track = card.track;
  const started = formatWhen(track?.startedAt ?? null);
  const created = card.created[0];
  const set = (patch: Partial<RouteCard>) => onChange((current) => ({ ...current, ...patch }));

  return (
    <CardShell
      card={card}
      icon="route"
      title={card.title.trim() || track?.name || 'Route'}
      saveLabel="Save route"
      busy={busy}
      onSave={onSave}
      onRemove={onRemove}
    >
      {track ? (
        <p className="text-sm">
          <span className="font-bold">{formatMiles(track.distanceM)}</span>
          {' · '}
          <span className="font-bold">{formatFeetGain(track.elevGainM)}</span>
          {started ? ` · ${started}` : ''}
          {card.fileName ? <span className="text-ink-2"> · {card.fileName}</span> : null}
        </p>
      ) : null}
      {track ? (
        <div className="h-48 isolate overflow-hidden panel">
          <GroupMap key={card.key} points={EMPTY} lines={lineOf(card)} focus={focusOf(card)} />
        </div>
      ) : null}
      {saved ? (
        <div className="space-y-2">
          {created ? (
            <p className="text-sm">
              Route saved. <Link href={`/routes/${created.id}`} className="font-bold underline">Open it</Link>
            </p>
          ) : null}
          {card.suggestions.length > 0 ? <SummitPrompts peaks={card.suggestions} /> : null}
        </div>
      ) : (
        <>
          {!track ? (
            <div className="space-y-1">
              <FileInput accept=".gpx,.fit,application/gpx+xml" onChange={(files) => { if (files[0]) onFile(files[0]); }} />
              {card.readError ? <p className="text-sm font-bold text-danger">{card.readError}</p> : null}
            </div>
          ) : null}
          <Field label="Title">
            <input
              maxLength={120}
              value={card.title}
              placeholder={track?.name ?? 'Route'}
              onChange={(event) => set({ title: event.target.value })}
              className="w-full"
            />
          </Field>
          <Field label="What were you doing?">
            <select
              value={card.activity}
              onChange={(event) => { if (isActivity(event.target.value)) set({ activity: event.target.value }); }}
              className="w-full"
            >
              {ACTIVITIES.map((activity) => (
                <option key={activity} value={activity}>{ACTIVITY_META[activity].label}</option>
              ))}
            </select>
          </Field>
          <Field label="Notes">
            <textarea
              rows={3}
              maxLength={4000}
              value={card.notes}
              onChange={(event) => set({ notes: event.target.value })}
              className="w-full"
            />
          </Field>
          <HideEndsToggle checked={card.hideEnds} onChange={(hideEnds) => set({ hideEnds })} />
        </>
      )}
    </CardShell>
  );
}
