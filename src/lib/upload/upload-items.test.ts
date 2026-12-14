import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cardProblems,
  cardTypeFromKind,
  chunk,
  droppedKind,
  hasUnsaved,
  postAttachments,
  publishLabel,
  publishOrder,
  type PhotoDraft,
  type PhotosCard,
  type PinCard,
  type PostCard,
  type RouteCard,
} from './upload-items';

const base = { status: 'draft' as const, error: null, created: [] };

function photo(key: string, savedId: string | null = null): PhotoDraft {
  return {
    key,
    url: `https://x.public.blob.vercel-storage.com/photos/${key}.jpg`,
    thumbUrl: '',
    width: 10,
    height: 10,
    lat: null,
    lng: null,
    source: null,
    takenAt: null,
    previewUrl: '',
    caption: '',
    savedId,
  };
}

const photos = (list: PhotoDraft[], preparing = 0): PhotosCard => ({ ...base, key: 'p', type: 'photos', photos: list, preparing });
const route = (track: RouteCard['track']): RouteCard => ({
  ...base,
  key: 'r',
  type: 'route',
  fileName: 'a.gpx',
  track,
  readError: null,
  title: '',
  notes: '',
  activity: 'hike',
  hideEnds: false,
  suggestions: [],
});
const pin = (fields: Partial<PinCard> = {}): PinCard => ({
  ...base,
  key: 'n',
  type: 'pin',
  title: '',
  pinKind: 'other',
  note: '',
  point: null,
  photos: [],
  photosBusy: false,
  ...fields,
});
const post = (fields: Partial<PostCard> = {}): PostCard => ({
  ...base,
  key: 'w',
  type: 'post',
  title: 'Trip',
  body: 'Went up.',
  attached: [],
  attachUpload: true,
  ...fields,
});
const TRACK = { name: null, points: [{ lat: 44, lng: -74, ele: null }, { lat: 44.1, lng: -74, ele: null }], distanceM: 100, elevGainM: 0 };

test('dropped files sort by type and name', () => {
  assert.equal(droppedKind({ name: 'IMG_1.HEIC', type: '' }), 'photo');
  assert.equal(droppedKind({ name: 'x', type: 'image/jpeg' }), 'photo');
  assert.equal(droppedKind({ name: 'Morning_Hike.GPX', type: 'application/octet-stream' }), 'gpx');
  assert.equal(droppedKind({ name: '1234.fit', type: '' }), 'fit');
  assert.equal(droppedKind({ name: 'notes.pdf', type: 'application/pdf' }), null);
});

test('cards say what is missing before they can save', () => {
  assert.deepEqual(cardProblems(photos([], 2)), ['Photos are still uploading.']);
  assert.deepEqual(cardProblems(photos([])), ['Add at least one photo.']);
  assert.deepEqual(cardProblems(route(null)), ['Choose a GPX or FIT file.']);
  assert.deepEqual(cardProblems(route(TRACK)), []);
  assert.deepEqual(cardProblems(pin()), ['Give the pin a name.', 'Place the pin on the map.']);
  assert.deepEqual(cardProblems(pin({ title: 'Spring', point: { lat: 44, lng: -74 } })), []);
  assert.deepEqual(cardProblems(post({ body: ' ' })), ['Write something in the post.']);
});

test('posts publish last and only ready cards publish', () => {
  const order = publishOrder([post(), route(TRACK), pin(), photos([photo('a')])]);
  assert.deepEqual(order.map((card) => card.type), ['route', 'photos', 'post']);
  assert.deepEqual(publishOrder([{ ...route(TRACK), status: 'saved' }]), []);
});

test('the footer counts photos one by one, skipping saved ones', () => {
  assert.equal(publishLabel([photos([photo('a'), photo('b', 'id'), photo('c')]), route(TRACK)]), 'Publish 3 items');
  assert.equal(publishLabel([route(TRACK)]), 'Publish 1 item');
  assert.equal(publishLabel([pin()]), 'Publish');
});

test('a post attaches what the rest of the page saved, once each', () => {
  const saved = { ...route(TRACK), status: 'saved' as const, created: [{ kind: 'route' as const, id: '1', label: 'R', thumb: null }] };
  const own = { kind: 'route' as const, id: '1', label: 'R', thumb: null };
  assert.equal(postAttachments(post({ attached: [own] }), [saved]).length, 1);
  assert.equal(postAttachments(post({ attachUpload: false }), [saved]).length, 0);
});

test('unsaved work is noticed so leaving can warn', () => {
  assert.equal(hasUnsaved([pin()]), false);
  assert.equal(hasUnsaved([pin({ title: 'x' })]), true);
  assert.equal(hasUnsaved([photos([photo('a', 'id')])]), false);
  assert.equal(hasUnsaved([{ ...route(TRACK), status: 'saved' }]), false);
});

test('old ?kind= links pick a starting card', () => {
  assert.equal(cardTypeFromKind('photo'), 'photos');
  assert.equal(cardTypeFromKind('pin'), 'pin');
  assert.equal(cardTypeFromKind('nope'), null);
  assert.equal(cardTypeFromKind(undefined), null);
});

test('chunk splits photo saves into action-sized groups', () => {
  assert.deepEqual(chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
});
