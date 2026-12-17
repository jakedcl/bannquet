'use client';

import { useEffect, useState, type SetStateAction } from 'react';
import { loadAttachCatalog } from '@/app/upload/publish-actions';
import { PostAttachmentsEditor } from '@/components/posts/PostAttachmentsEditor';
import type { AttachCatalogItem } from '@/lib/post-attach';
import type { DraftItem } from '@/lib/trip-draft';
import type { PostCard, UploadCard } from '@/lib/upload/upload-items';
import { CardShell, Field } from './CardShell';

function others(cards: readonly UploadCard[], self: string): string[] {
  const out: string[] = [];
  for (const card of cards) {
    if (card.key === self || card.type === 'post') continue;
    if (card.type === 'photos') {
      if (card.photos.length > 0) out.push(card.photos.length === 1 ? '1 photo' : `${card.photos.length} photos`);
    } else if (card.type === 'route') {
      if (card.track) out.push(card.title.trim() || card.track.name || 'a route');
    } else if (card.title.trim() || card.point) {
      out.push(card.title.trim() || 'a pin');
    }
  }
  return out;
}

export function PostCardView({
  card,
  cards,
  viewerId,
  initialCatalog,
  busy,
  onChange,
  onSave,
  onRemove,
}: {
  card: PostCard;
  cards: readonly UploadCard[];
  viewerId: string;
  /** Read on the server for `?kind=post`; otherwise loaded when the card opens. */
  initialCatalog: AttachCatalogItem[] | null;
  busy: boolean;
  onChange: (update: (card: PostCard) => PostCard) => void;
  onSave: () => void;
  onRemove: () => void;
}) {
  const [catalog, setCatalog] = useState<AttachCatalogItem[]>(initialCatalog ?? []);
  const needsCatalog = initialCatalog == null;
  useEffect(() => {
    if (!needsCatalog) return;
    let live = true;
    void loadAttachCatalog().then((items) => {
      if (live) setCatalog(items);
    });
    return () => {
      live = false;
    };
  }, [needsCatalog]);

  const set = (patch: Partial<PostCard>) => onChange((current) => ({ ...current, ...patch }));
  const setAttached = (next: SetStateAction<DraftItem[]>) =>
    onChange((current) => ({ ...current, attached: typeof next === 'function' ? next(current.attached) : next }));
  const rest = others(cards, card.key);

  return (
    <CardShell card={card} icon="post" title={card.title.trim() || 'Post'} saveLabel="Publish post" busy={busy} onSave={onSave} onRemove={onRemove}>
      <Field label="Title">
        <input maxLength={120} value={card.title} onChange={(event) => set({ title: event.target.value })} className="w-full" />
      </Field>
      <Field label="Body">
        <textarea
          rows={6}
          maxLength={8000}
          value={card.body}
          placeholder="What happened, where you went, links worth saving"
          onChange={(event) => set({ body: event.target.value })}
          className="w-full"
        />
      </Field>
      {rest.length > 0 ? (
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={card.attachUpload}
            onChange={(event) => set({ attachUpload: event.target.checked })}
          />
          <span>Attach the rest of this upload: {rest.join(', ')}</span>
        </label>
      ) : null}
      <PostAttachmentsEditor viewerId={viewerId} catalog={catalog} attached={card.attached} onChange={setAttached} />
    </CardShell>
  );
}
