'use server';

import { redirect } from 'next/navigation';
import { getViewer } from '@/app/sign-in/actions';
import { isActivity } from '@/lib/activities';
import { allPeaks, suggestSummits } from '@/lib/challenges';
import { packTrack, unpackTrack, type PackedTrack } from '@/lib/gpx';
import { listAttachCatalog } from '@/lib/post-attach-catalog';
import type { AttachCatalogItem } from '@/lib/post-attach';
import { APPROVAL_WAIT, canContribute } from '@/lib/membership';
import { redirectToSignIn } from '@/lib/sign-in-redirect';
import { addProfilePhotos, addProfileTrack, parseUploadedPhotos } from '@/lib/posts';
import { cleanRouteNotes, cleanRouteTitle, routeTitle } from '@/lib/route-title';
import { memberPeakSlugs } from '@/lib/summits';
import type { DraftItem } from '@/lib/trip-draft';

type SummitSuggestion = { slug: string; name: string };

async function summitsOnTrack(userId: string, track: PackedTrack): Promise<SummitSuggestion[]> {
  try {
    // Only peaks the member has not added yet.
    const added = await memberPeakSlugs(userId);
    return suggestSummits(track.points, added, await allPeaks());
  } catch (err) {
    console.error('Peak suggestions did not load', err);
    return [];
  }
}

function readTrack(formData: FormData): { track: PackedTrack | null; error: string | null } {
  const packed = String(formData.get('trackJson') ?? '');
  if (packed.trim()) return unpackTrack(packed);
  const raw = String(formData.get('gpxText') ?? '').trim();
  if (!raw) return { track: null, error: null };
  const track = packTrack(raw);
  if (!track) return { track: null, error: 'That GPX file has no route in it.' };
  return { track, error: null };
}

export async function publishProfileTrack(
  _prev: { error?: string; saved?: true; created?: DraftItem[]; suggestions?: SummitSuggestion[] } | null,
  formData: FormData,
): Promise<{ error?: string; saved?: true; created?: DraftItem[]; suggestions?: SummitSuggestion[] }> {
  const viewer = await getViewer();
  if (!viewer) return redirectToSignIn();
  if (!canContribute(viewer.role)) return { error: APPROVAL_WAIT };
  const activity = String(formData.get('activity') ?? '');
  if (!isActivity(activity)) return { error: 'Pick what you were doing.' };
  const track = readTrack(formData);
  if (track.error || !track.track) return { error: track.error ?? 'Choose a GPX file.' };
  const title = cleanRouteTitle(String(formData.get('title') ?? ''));
  const notes = cleanRouteNotes(String(formData.get('notes') ?? ''));
  let id = '';
  try {
    const hideEnds = formData.get('hideEnds') === 'on';
    id = await addProfileTrack({ userId: viewer.id, activity, track: track.track, title, notes, hideEnds });
  } catch {
    return { error: 'Could not save that route. Try again in a minute.' };
  }
  const created: DraftItem[] = [{ kind: 'route', id, label: routeTitle(title), thumb: null }];
  const suggestions = await summitsOnTrack(viewer.id, track.track);
  if (formData.get('inline') === '1') return { created, suggestions };
  redirect(`/routes/${id}`);
}

export async function publishProfilePhotos(
  _prev: { error?: string; saved?: true; created?: DraftItem[] } | null,
  formData: FormData,
): Promise<{ error?: string; saved?: true; created?: DraftItem[] }> {
  const viewer = await getViewer();
  if (!viewer) return redirectToSignIn();
  if (!canContribute(viewer.role)) return { error: APPROVAL_WAIT };
  const photos = parseUploadedPhotos(String(formData.get('photos') ?? ''));
  if (photos.error) return { error: photos.error };
  if (photos.photos.length === 0) return { error: 'Choose a photo.' };
  let saved: Array<{ id: string; url: string; thumbUrl: string | null }> = [];
  try {
    saved = await addProfilePhotos({ userId: viewer.id, photos: photos.photos });
  } catch {
    return { error: 'Could not save those photos. Try again in a minute.' };
  }
  if (saved.length === 0) return { error: 'Choose a photo.' };
  const created: DraftItem[] = saved.map((photo) => ({
    kind: 'photo',
    id: photo.id,
    label: 'Photo',
    thumb: photo.thumbUrl ?? photo.url,
    photoUrl: photo.url,
    photoThumbUrl: photo.thumbUrl,
  }));
  if (formData.get('inline') === '1') return { created };
  redirect(`/photos/${saved[0].id}`);
}

/**
 * Pins, routes and photos a post can attach, read only when a post card is
 * opened on the upload page (the list is not cached and covers every item).
 */
export async function loadAttachCatalog(): Promise<AttachCatalogItem[]> {
  const viewer = await getViewer();
  if (!viewer || !canContribute(viewer.role)) return [];
  try {
    return await listAttachCatalog();
  } catch (err) {
    console.error('Attach catalog did not load', err);
    return [];
  }
}
