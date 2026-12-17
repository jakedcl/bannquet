'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { createPinAction } from '@/app/pins/actions';
import { createPostAction } from '@/app/posts/actions';
import { publishProfilePhotos, publishProfileTrack } from '@/app/upload/publish-actions';
import { Button } from '@/components/hub/Button';
import { Icon, IconBadge } from '@/components/icons/Icon';
import { PublicPostNotice } from '@/components/hub/PublicPostNotice';
import { preparePhoto } from '@/components/posts/prepare-photo';
import { packFitTrack } from '@/lib/fit';
import { packTrack } from '@/lib/gpx';
import { cleanRouteTitle, routeTitle } from '@/lib/route-title';
import type { AttachCatalogItem } from '@/lib/post-attach';
import type { DraftItem } from '@/lib/trip-draft';
import {
  PHOTOS_PER_SAVE,
  UPLOAD_ACCEPT,
  chunk,
  droppedKind,
  hasUnsaved,
  isReady,
  postAttachments,
  publishLabel,
  publishOrder,
  type PhotosCard,
  type PinCard,
  type PostCard,
  type RouteCard,
  type UploadCard,
  type UploadCardType,
} from '@/lib/upload/upload-items';
import { PhotosCardView } from './PhotosCardView';
import { PinCardView } from './PinCardView';
import { PostCardView } from './PostCardView';
import { RouteCardView } from './RouteCardView';

const NEW = { status: 'draft' as const, error: null, created: [] };

function newCard(type: UploadCardType, key: string, preset: DraftItem[] = []): UploadCard {
  if (type === 'photos') return { ...NEW, key, type, photos: [], preparing: 0 };
  if (type === 'route') {
    return { ...NEW, key, type, fileName: null, track: null, readError: null, title: '', notes: '', activity: 'hike', hideEnds: false, suggestions: [] };
  }
  if (type === 'pin') return { ...NEW, key, type, title: '', pinKind: 'other', note: '', point: null, photos: [], photosBusy: false };
  return { ...NEW, key, type, title: '', body: '', attached: preset, attachUpload: true };
}

async function readRoute(file: File): Promise<{ track: RouteCard['track']; error: string | null }> {
  try {
    const kind = droppedKind(file);
    const track = kind === 'fit' ? packFitTrack(new Uint8Array(await file.arrayBuffer())) : packTrack(await file.text());
    return track ? { track, error: null } : { track: null, error: `${file.name} has no route in it.` };
  } catch {
    return { track: null, error: `${file.name} could not be read.` };
  }
}

function suggestedTitle(name: string | null): string {
  const cleaned = cleanRouteTitle(name ?? '');
  return cleaned && routeTitle(cleaned) !== 'Route' ? cleaned : '';
}

export function UploadWorkspace({
  viewerId,
  start,
  preset,
  catalog,
}: {
  viewerId: string;
  /** From `?kind=`: one empty card of that type to begin with. */
  start: UploadCardType | null;
  preset: DraftItem[];
  /** Read on the server only for `?kind=post`. */
  catalog: AttachCatalogItem[] | null;
}) {
  const [cards, setCards] = useState<UploadCard[]>(() => (start ? [newCard(start, 'start', preset)] : []));
  const cardsRef = useRef(cards);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    cardsRef.current = cards;
  }, [cards]);

  const update = useCallback(<T extends UploadCard>(key: string, fn: (card: T) => T) => {
    setCards((current) => {
      const next = current.map((card) => (card.key === key ? fn(card as T) : card));
      cardsRef.current = next;
      return next;
    });
  }, []);

  const add = useCallback((card: UploadCard) => {
    setCards((current) => {
      const next = [...current, card];
      cardsRef.current = next;
      return next;
    });
  }, []);

  const remove = (key: string) => setCards((current) => current.filter((card) => card.key !== key));

  const setRouteFile = useCallback(async (key: string, file: File) => {
    const { track, error } = await readRoute(file);
    update<RouteCard>(key, (card) => ({
      ...card,
      fileName: file.name,
      track,
      readError: error,
      title: card.title || suggestedTitle(track?.name ?? null),
    }));
  }, [update]);

  const addPhotos = useCallback(async (files: File[], into?: string) => {
    if (files.length === 0) return;
    const open = into ?? cardsRef.current.find((card) => card.type === 'photos' && card.status !== 'saved')?.key;
    const key = open ?? crypto.randomUUID();
    if (!open) add(newCard('photos', key));
    update<PhotosCard>(key, (card) => ({ ...card, preparing: card.preparing + files.length, error: null }));
    // One at a time: phones run out of memory decoding several big photos at once.
    for (const file of files) {
      try {
        const photo = await preparePhoto(file);
        update<PhotosCard>(key, (card) => ({
          ...card,
          status: card.status === 'saved' ? 'draft' : card.status,
          preparing: card.preparing - 1,
          photos: [...card.photos, { ...photo, key: crypto.randomUUID(), caption: '', savedId: null }],
        }));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'That photo did not upload.';
        update<PhotosCard>(key, (card) => ({ ...card, preparing: card.preparing - 1, error: `${file.name}: ${message}` }));
      }
    }
  }, [add, update]);

  const addFiles = useCallback((files: File[]) => {
    const photos: File[] = [];
    const missed: string[] = [];
    for (const file of files) {
      const kind = droppedKind(file);
      if (kind === 'photo') {
        photos.push(file);
      } else if (kind === 'gpx' || kind === 'fit') {
        // Fill an empty route card first (one opened from "?kind=route").
        const empty = cardsRef.current.find((card) => card.type === 'route' && !card.track && card.status !== 'saved');
        const key = empty?.key ?? crypto.randomUUID();
        if (!empty) add(newCard('route', key));
        void setRouteFile(key, file);
      } else {
        missed.push(file.name);
      }
    }
    setSkipped(missed);
    void addPhotos(photos);
  }, [add, addPhotos, setRouteFile]);

  // Drop anywhere on the page, and paste screenshots.
  useEffect(() => {
    let depth = 0;
    const hasFiles = (event: DragEvent) => Array.from(event.dataTransfer?.types ?? []).includes('Files');
    const enter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth += 1;
      setDragging(true);
    };
    const leave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragging(false);
    };
    const over = (event: DragEvent) => {
      if (hasFiles(event)) event.preventDefault();
    };
    const drop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth = 0;
      setDragging(false);
      addFiles(Array.from(event.dataTransfer?.files ?? []));
    };
    const paste = (event: ClipboardEvent) => {
      const files = Array.from(event.clipboardData?.files ?? []);
      if (files.length === 0) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea') && files.every((file) => !file.type.startsWith('image/'))) return;
      event.preventDefault();
      addFiles(files);
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragleave', leave);
    window.addEventListener('dragover', over);
    window.addEventListener('drop', drop);
    window.addEventListener('paste', paste);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('dragover', over);
      window.removeEventListener('drop', drop);
      window.removeEventListener('paste', paste);
    };
  }, [addFiles]);

  // Warn before leaving with work that is not saved.
  const unsaved = hasUnsaved(cards);
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);

  async function save(card: UploadCard): Promise<boolean> {
    update(card.key, (current) => ({ ...current, status: 'saving', error: null }));
    const fail = (error: string) => {
      update(card.key, (current) => ({ ...current, status: 'error', error }));
      return false;
    };
    try {
      if (card.type === 'photos') {
        const created: DraftItem[] = [...card.created];
        for (const group of chunk(card.photos.filter((photo) => !photo.savedId), PHOTOS_PER_SAVE)) {
          const form = new FormData();
          form.set('inline', '1');
          form.set('photos', JSON.stringify(group.map((photo) => ({
            url: photo.url,
            thumbUrl: photo.thumbUrl,
            width: photo.width,
            height: photo.height,
            lat: photo.lat,
            lng: photo.lng,
            source: photo.source,
            takenAt: photo.takenAt,
            caption: photo.caption,
          }))));
          const result = await publishProfilePhotos(null, form);
          if (result.error) return fail(result.error);
          const byUrl = new Map((result.created ?? []).map((item) => [item.photoUrl, item.id]));
          created.push(...(result.created ?? []));
          update<PhotosCard>(card.key, (current) => ({
            ...current,
            created: [...created],
            photos: current.photos.map((photo) => ({ ...photo, savedId: photo.savedId ?? byUrl.get(photo.url) ?? null })),
          }));
        }
        update(card.key, (current) => ({ ...current, status: 'saved' }));
        return true;
      }
      if (card.type === 'route') {
        if (!card.track) return fail('Choose a GPX or FIT file.');
        const form = new FormData();
        form.set('inline', '1');
        form.set('trackJson', JSON.stringify(card.track));
        form.set('title', card.title);
        form.set('notes', card.notes);
        form.set('activity', card.activity);
        if (card.hideEnds) form.set('hideEnds', 'on');
        const result = await publishProfileTrack(null, form);
        if (result.error) return fail(result.error);
        update<RouteCard>(card.key, (current) => ({
          ...current,
          status: 'saved',
          created: result.created ?? [],
          suggestions: result.suggestions ?? [],
        }));
        return true;
      }
      if (card.type === 'pin') {
        if (!card.point) return fail('Place the pin on the map.');
        const form = new FormData();
        form.set('inline', '1');
        form.set('title', card.title);
        form.set('kind', card.pinKind);
        form.set('note', card.note);
        form.set('lat', String(card.point.lat));
        form.set('lng', String(card.point.lng));
        form.set('photos', JSON.stringify(card.photos.map((photo) => ({
          url: photo.url,
          thumbUrl: photo.thumbUrl,
          width: photo.width,
          height: photo.height,
          lat: photo.lat,
          lng: photo.lng,
          source: photo.source,
          takenAt: photo.takenAt,
        }))));
        const result = await createPinAction(null, form);
        if (result.error) return fail(result.error);
        update<PinCard>(card.key, (current) => ({ ...current, status: 'saved', created: result.created ?? [] }));
        return true;
      }
      const form = new FormData();
      form.set('title', card.title);
      form.set('body', card.body);
      for (const item of postAttachments(card, cardsRef.current)) form.append(item.kind, item.id);
      // Saving a post leaves for the post's page; an error comes back here.
      const result = await createPostAction(null, form);
      if (result?.error) return fail(result.error);
      update(card.key, (current) => ({ ...current, status: 'saved' }));
      return true;
    } catch (err) {
      // Next's redirect after saving a post is thrown; let it through.
      if (err && typeof err === 'object' && 'digest' in err && String((err as { digest: unknown }).digest).startsWith('NEXT_REDIRECT')) throw err;
      return fail('Could not save that. Try again in a minute.');
    }
  }

  /** A post saves what it attaches first; everything else saves on its own. */
  function saveOne(key: string) {
    startTransition(async () => {
      const card = cardsRef.current.find((item) => item.key === key);
      if (!card || !isReady(card)) return;
      if (card.type === 'post' && card.attachUpload) {
        for (const other of publishOrder(cardsRef.current)) {
          if (other.type === 'post') continue;
          await save(other);
        }
      }
      const fresh = cardsRef.current.find((item) => item.key === key);
      if (fresh) await save(fresh);
    });
  }

  function saveAll() {
    startTransition(async () => {
      for (const card of publishOrder(cardsRef.current)) {
        const fresh = cardsRef.current.find((item) => item.key === card.key);
        if (fresh && isReady(fresh)) await save(fresh);
      }
    });
  }

  const located = cards
    .flatMap((card) => (card.type === 'photos' ? card.photos : []))
    .find((photo) => photo.lat != null && photo.lng != null);
  const photoSpot = located ? { lat: located.lat as number, lng: located.lng as number } : null;
  const ready = publishOrder(cards);
  const savedCount = cards.filter((card) => card.status === 'saved').length;

  return (
    <div className="space-y-4">
      <PublicPostNotice />
      {cards.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-ink-2">
            {savedCount > 0 ? `${savedCount} saved. ` : ''}
            {ready.length === 0 && savedCount < cards.length ? 'Fill in the cards below to publish.' : ''}
          </p>
          <Button kind="yellow" size="lg" disabled={pending || ready.length === 0} onClick={saveAll}>
            {pending ? 'Publishing…' : publishLabel(cards)}
          </Button>
        </div>
      ) : null}
      <label
        className={`flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed p-6 text-center transition-colors ${
          dragging ? 'border-brand bg-brand-soft' : 'border-bevel-dark bg-surface-cream hover:bg-surface'
        }`}
      >
        <IconBadge name="upload" size="lg" tone={dragging ? 'yellow' : 'green'} />
        <span className="text-lg font-bold">{dragging ? 'Drop to add' : 'Drop photos, GPX or FIT files'}</span>
        <span className="text-sm text-ink-2">or tap to choose. You can also paste a photo.</span>
        <input
          type="file"
          multiple
          accept={UPLOAD_ACCEPT}
          className="sr-only"
          onChange={(event) => {
            addFiles(Array.from(event.target.files ?? []));
            event.target.value = '';
          }}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button kind="gray" className="gap-2" onClick={() => add(newCard('pin', crypto.randomUUID()))}><Icon name="pin" className="h-5 w-5" strokeWidth={2} />Add pin</Button>
        <Button kind="gray" className="gap-2" onClick={() => add(newCard('post', crypto.randomUUID()))}><Icon name="post" className="h-5 w-5" strokeWidth={2} />Add post</Button>
        <Button kind="gray" className="gap-2" onClick={() => add(newCard('route', crypto.randomUUID()))}><Icon name="route" className="h-5 w-5" strokeWidth={2} />Add route</Button>
      </div>
      {skipped.length > 0 ? (
        <p className="text-sm font-bold text-danger">
          Can&apos;t use {skipped.join(', ')}. Bannquet takes photos, GPX and FIT files.
        </p>
      ) : null}

      {cards.map((card) => {
        const props = { busy: pending, onRemove: () => remove(card.key), onSave: () => saveOne(card.key) };
        if (card.type === 'photos') {
          return (
            <PhotosCardView
              key={card.key}
              card={card}
              {...props}
              onChange={(fn) => update<PhotosCard>(card.key, fn)}
              onAddFiles={(files) => { void addPhotos(files, card.key); }}
            />
          );
        }
        if (card.type === 'route') {
          return (
            <RouteCardView
              key={card.key}
              card={card}
              {...props}
              onChange={(fn) => update<RouteCard>(card.key, fn)}
              onFile={(file) => { void setRouteFile(card.key, file); }}
            />
          );
        }
        if (card.type === 'pin') {
          return <PinCardView key={card.key} card={card} {...props} photoSpot={photoSpot} onChange={(fn) => update<PinCard>(card.key, fn)} />;
        }
        return (
          <PostCardView
            key={card.key}
            card={card}
            cards={cards}
            viewerId={viewerId}
            initialCatalog={card.key === 'start' ? catalog : null}
            {...props}
            onChange={(fn) => update<PostCard>(card.key, fn)}
          />
        );
      })}
    </div>
  );
}
