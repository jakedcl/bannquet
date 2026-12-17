'use client';

import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { draftPhotoSources, SmallPhotoImage } from '@/components/ui/SmallPhotoImage';
import { SearchBar } from '@/components/ui/SearchBar';
import type { AttachCatalogItem, AttachRefKind } from '@/lib/post-attach';
import { buttonClass, chipClass } from '@/components/hub/Button';
import { CloseIcon } from '@/components/hub/Icons';

const GROUPS: Array<{ id: AttachRefKind; label: string }> = [
  { id: 'pin', label: 'Pins' },
  { id: 'route', label: 'Routes' },
  { id: 'photo', label: 'Photos' },
];

export type AttachPickerHandle = { open: () => void };

export const AttachPicker = forwardRef<AttachPickerHandle, {
  catalog: AttachCatalogItem[];
  viewerId: string;
  onPick: (item: AttachCatalogItem) => void;
}>(function AttachPicker({ catalog, viewerId, onPick }, ref) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [tab, setTab] = useState<'mine' | 'everyone'>('mine');
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const visible = catalog.filter((item) => {
    if (tab === 'mine' && item.ownerId !== viewerId) return false;
    if (needle && !`${item.label} ${item.ownerName}`.toLowerCase().includes(needle)) return false;
    return true;
  });

  useImperativeHandle(ref, () => ({
    open() {
      setTab('mine');
      setQuery('');
      dialogRef.current?.showModal();
    },
  }));

  return (
    <dialog
      ref={dialogRef}
      aria-label="Attach a pin, route, or photo"
      className="dialog"
      onClick={(event) => {
        if (event.target === dialogRef.current) dialogRef.current.close();
      }}
    >
      <div className="panel-bar !py-1.5">
          <h2 className="min-w-0 flex-1">Attach</h2>
          <button type="button" aria-label="Close" className={buttonClass('gray', 'icon')} onClick={() => dialogRef.current?.close()}>
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
        <div className="dialog-body">
      <div className="mb-3 flex gap-2">
        <button
          type="button"
          className={`${chipClass(tab === 'mine')}`}
          onClick={() => setTab('mine')}
        >
          Mine
        </button>
        <button
          type="button"
          className={`${chipClass(tab === 'everyone')}`}
          onClick={() => setTab('everyone')}
        >
          Everyone
        </button>
      </div>
      <SearchBar value={query} onChange={setQuery} placeholder="Search pins, routes, photos" label="Search attachments" />
      <div className="mt-3 max-h-72 space-y-3 overflow-y-auto">
        {visible.length === 0 ? (
          <p className="text-sm">{tab === 'mine' ? 'Nothing of yours yet.' : 'Nothing saved here yet.'}</p>
        ) : GROUPS.map((group) => {
          const items = visible.filter((item) => item.kind === group.id);
          if (items.length === 0) return null;
          return (
            <section key={group.id}>
              <h3 className="text-xs font-bold uppercase tracking-wide">{group.label}</h3>
              <ul className="mt-1 space-y-1">
                {items.map((item) => (
                  <li key={`${item.kind}-${item.id}`}>
                    <button
                      type="button"
                      className="flex min-h-11 w-full items-center gap-2 py-1 text-left text-sm"
                      onClick={() => {
                        onPick(item);
                        dialogRef.current?.close();
                      }}
                    >
                      <Thumb item={item} />
                      <span className="min-w-0">
                        <span className="block truncate font-bold underline">{item.label}</span>
                        {tab === 'everyone' ? <span className="block truncate text-xs text-ink-2">{item.ownerName}</span> : null}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      </div>
    </dialog>
  );
});

function Thumb({ item }: { item: AttachCatalogItem }) {
  const photo = draftPhotoSources(item);
  if (photo) {
    return (
      <SmallPhotoImage
        url={photo.url}
        thumbUrl={photo.thumbUrl}
        alt={item.label}
        width={32}
        height={32}
        className="h-8 w-8 shrink-0 object-cover"
      />
    );
  }
  const color = item.kind === 'pin' ? 'bg-kind-pin' : item.kind === 'route' ? 'bg-kind-route' : 'bg-kind-photo';
  return <span className={`inline-block h-8 w-8 shrink-0 ${color}`} aria-hidden="true" />;
}
