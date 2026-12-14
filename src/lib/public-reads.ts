import { unstable_cache } from 'next/cache';
import { listChatMessages } from '@/lib/chat';
import { listPhotoMembers, listGalleryPhotos } from '@/lib/gallery';
import { listPosts } from '@/lib/feed-posts';
import { loadPhoto, loadRoute } from '@/lib/library';
import { listApprovedMembers } from '@/lib/members-directory';
import { loadLinkedPhotosForRoute } from '@/lib/photo-route-links';
import { loadPin } from '@/lib/pins';
import { listPostsMentioning } from '@/lib/post-attachments';
import { MAP_TAG } from '@/lib/posts';

/**
 * What a signed-out visitor sees on a pin, route or photo page, read once and kept for a week.
 *
 * Why: crawlers walk ~1,000 of these pages a day. Each uncached read woke the Neon database, and Neon's free plan
 * suspends it only after 5 idle minutes and caps compute at 100 CU-hours a month. A short cache did not help, because
 * each page is only visited about twice a day; the copy has to outlive that gap.
 *
 * Safe because every write that changes what these pages show drops the copies: pin, route and photo writes and
 * photo-route links call bumpMapCache() (MAP_TAG), and so do post writes and profile renames. A signed-in viewer
 * always reads live (the page passes their id), and none of these reads depend on who is looking when nobody is.
 * Errors are never cached, so a failed read is retried on the next visit.
 */
export const PUBLIC_ITEM_CACHE_SECONDS = 7 * 24 * 60 * 60;

const options = { tags: [MAP_TAG], revalidate: PUBLIC_ITEM_CACHE_SECONDS };

const cachedPin = unstable_cache(loadPin, ['public-pin-v1'], options);
const cachedRoute = unstable_cache((id: string) => loadRoute(id, null), ['public-route-v1'], options);
const cachedPhoto = unstable_cache((id: string) => loadPhoto(id, null), ['public-photo-v1'], options);
const cachedRoutePhotos = unstable_cache((id: string) => loadLinkedPhotosForRoute(id, null), ['public-route-photos-v1'], options);
const cachedMentions = unstable_cache(
  (kind: 'pin' | 'route' | 'photo', id: string) => listPostsMentioning(kind, id),
  ['public-mentions-v1'],
  options,
);

/**
 * The list pages. They read the same rows for everyone and every write that changes them calls bumpMapCache()
 * (photo, post, profile and approval writes), so a few hours is the backstop, not the freshness. Signed-out chat is
 * read-only and slower to refresh; a signed-in member always reads live.
 */
const listOptions = { tags: [MAP_TAG], revalidate: 3 * 60 * 60 };
export const listMembersCached = unstable_cache(listApprovedMembers, ['public-members-v1'], listOptions);
export const listGalleryCached = unstable_cache(listGalleryPhotos, ['public-gallery-v1'], listOptions);
export const listPhotoMembersCached = unstable_cache(listPhotoMembers, ['public-photo-members-v1'], listOptions);
export const listPostsCached = unstable_cache(listPosts, ['public-posts-v1'], listOptions);
const cachedChat = unstable_cache(() => listChatMessages(), ['public-chat-v1'], { revalidate: 2 * 60 * 60 });
export const listChatMessagesFor = (viewerId: string | null) => (viewerId ? listChatMessages() : cachedChat());

export const loadPinFor = (id: string, viewerId: string | null) => (viewerId ? loadPin(id) : cachedPin(id));
export const loadRouteFor = (id: string, viewerId: string | null) => (viewerId ? loadRoute(id, viewerId) : cachedRoute(id));
export const loadPhotoFor = (id: string, viewerId: string | null) => (viewerId ? loadPhoto(id, viewerId) : cachedPhoto(id));
export const loadRoutePhotosFor = (id: string, viewerId: string | null) =>
  viewerId ? loadLinkedPhotosForRoute(id, viewerId) : cachedRoutePhotos(id);
export const listMentionsFor = (kind: 'pin' | 'route' | 'photo', id: string, viewerId: string | null) =>
  viewerId ? listPostsMentioning(kind, id) : cachedMentions(kind, id);
