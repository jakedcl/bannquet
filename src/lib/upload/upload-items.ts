import type { Activity } from '@/lib/activities';
import type { PackedTrack } from '@/lib/gpx';
import type { PinKind } from '@/lib/pin-kinds';
import type { DraftItem } from '@/lib/trip-draft';

/**
 * The unified upload page (`/upload`): every dropped file becomes an editable
 * card. This file holds the card shapes and the rules that don't need React.
 */

export type DroppedKind = 'photo' | 'gpx' | 'fit';

const PHOTO_EXT = /\.(jpe?g|png|heic|heif|webp|gif|avif|tiff?)$/i;

/** What a dropped file is, from its MIME type and name. Null when the page can't use it. */
export function droppedKind(file: { name: string; type: string }): DroppedKind | null {
  const name = file.name.toLowerCase();
  if (name.endsWith('.gpx') || file.type === 'application/gpx+xml') return 'gpx';
  if (name.endsWith('.fit')) return 'fit';
  if (file.type.startsWith('image/') || PHOTO_EXT.test(name)) return 'photo';
  return null;
}

/** What the file picker offers. Phones list photos first; .gpx and .fit stay pickable from Files. */
export const UPLOAD_ACCEPT = 'image/*,.gpx,.fit,application/gpx+xml';

export type CardStatus = 'draft' | 'saving' | 'saved' | 'error';

type CardBase = {
  key: string;
  status: CardStatus;
  error: string | null;
  /** What the save made, for links on the card and for a post's attachments. */
  created: DraftItem[];
};

export type PhotoDraft = {
  key: string;
  url: string;
  thumbUrl: string;
  width: number;
  height: number;
  lat: number | null;
  lng: number | null;
  source: 'exif' | 'manual' | null;
  takenAt: string | null;
  previewUrl: string;
  caption: string;
  /** Set once this photo is saved, so a retry only sends the rest. */
  savedId: string | null;
};

export type PhotosCard = CardBase & {
  type: 'photos';
  photos: PhotoDraft[];
  /** Files still being resized and uploaded. */
  preparing: number;
};

export type SummitSuggestion = { slug: string; name: string };

export type RouteCard = CardBase & {
  type: 'route';
  fileName: string | null;
  track: PackedTrack | null;
  readError: string | null;
  title: string;
  notes: string;
  activity: Activity;
  hideEnds: boolean;
  suggestions: SummitSuggestion[];
};

export type UploadedPinPhoto = Omit<PhotoDraft, 'key' | 'caption' | 'savedId'>;

export type PinCard = CardBase & {
  type: 'pin';
  title: string;
  pinKind: PinKind;
  note: string;
  point: { lat: number; lng: number } | null;
  photos: UploadedPinPhoto[];
  photosBusy: boolean;
};

export type PostCard = CardBase & {
  type: 'post';
  title: string;
  body: string;
  /** Items picked by hand or from the link (`?kind=post&pin=…`). */
  attached: DraftItem[];
  /** Attach what the other cards on this page save. */
  attachUpload: boolean;
};

export type UploadCard = PhotosCard | RouteCard | PinCard | PostCard;
export type UploadCardType = UploadCard['type'];

/** Most photos one save action takes (see `parseUploadedPhotos`). */
export const PHOTOS_PER_SAVE = 12;

export function chunk<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let at = 0; at < items.length; at += size) out.push(items.slice(at, at + size));
  return out;
}

/** Why a card can't be saved yet, in words for the card. Empty when it is ready. */
export function cardProblems(card: UploadCard): string[] {
  const out: string[] = [];
  if (card.type === 'photos') {
    if (card.preparing > 0) out.push('Photos are still uploading.');
    if (card.photos.length === 0 && card.preparing === 0) out.push('Add at least one photo.');
  } else if (card.type === 'route') {
    if (!card.track) out.push('Choose a GPX or FIT file.');
  } else if (card.type === 'pin') {
    if (!card.title.trim()) out.push('Give the pin a name.');
    if (!card.point) out.push('Place the pin on the map.');
    if (card.photosBusy) out.push('Photos are still uploading.');
  } else {
    if (!card.title.trim()) out.push('Add a title.');
    if (!card.body.trim()) out.push('Write something in the post.');
  }
  return out;
}

export function isReady(card: UploadCard): boolean {
  return card.status !== 'saved' && card.status !== 'saving' && cardProblems(card).length === 0;
}

/**
 * Save order for "Publish all": pins, routes and photos first, posts last, so
 * a post can attach what was just saved (and saving a post leaves the page).
 */
export function publishOrder(cards: readonly UploadCard[]): UploadCard[] {
  const ready = cards.filter(isReady);
  return [...ready.filter((card) => card.type !== 'post'), ...ready.filter((card) => card.type === 'post')];
}

/** Items a post on this page attaches: its own list, then what the other cards saved. */
export function postAttachments(post: PostCard, cards: readonly UploadCard[]): DraftItem[] {
  const out: DraftItem[] = [];
  const seen = new Set<string>();
  const add = (item: DraftItem) => {
    const key = `${item.kind}:${item.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(item);
  };
  post.attached.forEach(add);
  if (post.attachUpload) {
    for (const card of cards) {
      if (card.key === post.key || card.type === 'post') continue;
      card.created.forEach(add);
    }
  }
  return out;
}

/** Cards that still hold something a person typed or dropped and hasn't saved. */
export function hasUnsaved(cards: readonly UploadCard[]): boolean {
  return cards.some((card) => {
    if (card.status === 'saved') return false;
    if (card.type === 'photos') return card.photos.some((photo) => !photo.savedId) || card.preparing > 0;
    if (card.type === 'route') return card.track != null;
    if (card.type === 'pin') return Boolean(card.title.trim() || card.note.trim() || card.point || card.photos.length);
    return Boolean(card.title.trim() || card.body.trim());
  });
}

/** `?kind=` from the old four-row page and from buttons across the site. */
export function cardTypeFromKind(kind: string | undefined): UploadCardType | null {
  if (kind === 'photo') return 'photos';
  if (kind === 'route' || kind === 'pin' || kind === 'post') return kind;
  return null;
}

/** Saved-label counts for the footer button: "Publish 3 items". */
export function publishLabel(cards: readonly UploadCard[]): string {
  const ready = publishOrder(cards);
  let count = 0;
  for (const card of ready) {
    count += card.type === 'photos' ? card.photos.filter((photo) => !photo.savedId).length : 1;
  }
  if (count === 0) return 'Publish';
  return `Publish ${count} ${count === 1 ? 'item' : 'items'}`;
}
