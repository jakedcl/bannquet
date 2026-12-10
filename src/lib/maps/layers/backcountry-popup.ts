import {
  AT_INFO_URL,
  MA_DCR_INFO_URL,
  NH_GRANIT_INFO_URL,
  PAD_US_INFO_URL,
  USFS_INFO_URL,
  VT_ANR_INFO_URL,
} from '@/lib/backcountry/sources';
import { NY_DEC_INFO_URL } from '@/lib/backcountry/ny-dec';
import { relatedLinks } from '@/lib/maps/related-links';
import type { MapPopupModel } from '@/lib/maps/popup-model';

/** What a tapped backcountry feature is called in the popup's kind line. */
export const BACKCOUNTRY_KIND_LABELS: Record<string, string> = {
  trail: 'Hiking trail',
  at_trail: 'Appalachian Trail',
  shelter: 'Lean-to / shelter',
  hut: 'Hut / lodge',
  campsite: 'Primitive campsite',
  firetower: 'Fire tower / lookout',
  trailhead: 'Trailhead',
  parking: 'Parking',
  vista: 'Scenic vista',
  park_boundary: 'Park boundary',
  public_land: 'Public land',
};

const SOURCE_NAMES: Record<string, string> = {
  'ny-dec': 'NYS DEC',
  nh: 'NH GRANIT',
  vt: 'VT ANR',
  ma: 'MA DCR',
  at: 'NPS and Appalachian Trail Conservancy',
  usfs: 'USDA Forest Service',
  'pad-us': 'USGS PAD-US',
};

const SOURCE_INFO_HREF: Record<string, string> = {
  'ny-dec': NY_DEC_INFO_URL,
  nh: NH_GRANIT_INFO_URL,
  vt: VT_ANR_INFO_URL,
  ma: MA_DCR_INFO_URL,
  at: AT_INFO_URL,
  usfs: USFS_INFO_URL,
  'pad-us': PAD_US_INFO_URL,
};

const GENERIC_POINT_NAMES = new Set([
  'site',
  'trailhead',
  'parking',
  'trail',
  'recreation site',
  'feature',
  'lean-to',
  'shelter',
]);

export type BackcountryPopupInput = {
  properties: Record<string, string | undefined>;
  lng: number;
  lat: number;
};

/** The feature's own name, or its kind when the source only calls it "Site" or "Parking". */
export function backcountryPopupTitle(properties: Record<string, string | undefined>): string {
  const raw = (properties.name ?? '').trim();
  if (raw && !GENERIC_POINT_NAMES.has(raw.toLowerCase())) return raw;
  const kind = properties.kind ? (BACKCOUNTRY_KIND_LABELS[properties.kind] ?? properties.kind) : '';
  return kind || 'Feature';
}

/**
 * The shared popup for a backcountry feature: its kind, state, the official source as the credit, and links to the
 * nearest mountain forecast and the nearest list peak. Nothing here reads the database.
 */
export function backcountryPopupModel({ properties, lng, lat }: BackcountryPopupInput): MapPopupModel {
  const source = properties.source ?? '';
  const state = (properties.state ?? '').trim();
  const href = properties.href || (source ? SOURCE_INFO_HREF[source] : '') || undefined;
  const sourceName = SOURCE_NAMES[source] ?? (source || undefined);
  return {
    title: backcountryPopupTitle(properties),
    kindLabel: properties.kind ? (BACKCOUNTRY_KIND_LABELS[properties.kind] ?? properties.kind) : 'Feature',
    details: state ? [state] : [],
    source: sourceName || href ? { name: sourceName ?? 'Official source', href } : undefined,
    links: relatedLinks({ lat, lng }),
  };
}
