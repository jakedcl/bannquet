import { activityLabel, leafMeta, type MapLeaf } from '@/lib/maps/map-leaf';
import type { MapPopupModel } from '@/lib/maps/popup-model';

function kindLabelForLeaf(leaf: MapLeaf): string {
  if (leaf.kind === 'route' || leaf.trackId) return 'Route';
  if (leaf.kind === 'pin') return leaf.category?.trim() || 'Pin';
  if (leaf.kind === 'photo') return 'Photo';
  return activityLabel(leaf.activity);
}

function pageLabel(leaf: MapLeaf): string {
  if (leaf.kind === 'route' || leaf.trackId) return 'Open route';
  if (leaf.kind === 'photo') return 'Open photo';
  return 'Open';
}

export function mapLeafPopupModel(leaf: MapLeaf): MapPopupModel {
  return {
    title: leaf.title,
    kindLabel: kindLabelForLeaf(leaf),
    subtitle: leafMeta(leaf),
    links: [{ kind: 'page', label: pageLabel(leaf), href: leaf.href }],
    at: { lat: leaf.lat, lng: leaf.lng },
    hideGridForecastChip: true,
  };
}

export function mapLeafPopupModels(leaves: MapLeaf[]): MapPopupModel[] {
  return leaves.map(mapLeafPopupModel);
}