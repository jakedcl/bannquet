export type PopupHitFeature = {
  id?: string | number;
  properties?: Record<string, unknown> | null;
  layer?: { id: string };
};

export type PopupHit<TFeature extends PopupHitFeature = PopupHitFeature> = {
  layerId: string;
  feature: TFeature;
};

function featureKey(feature: PopupHitFeature): string {
  const props = feature.properties ?? {};
  const kind = String(props.kind ?? props.type ?? '');
  const id = feature.id != null ? String(feature.id) : '';
  const objectId = String(props.objectId ?? props.object_id ?? '');
  const name = String(props.name ?? props.title ?? '');
  const href = String(props.href ?? '');
  // Same GeoJSON feature is often queried from a visible layer and a larger hit layer; layer id must not split the key.
  return [kind, id, objectId, name, href].join('|');
}

/** Top-most first; drop duplicate features at the same spot. */
export function dedupeMapPopupHits<T extends PopupHitFeature>(
  hits: readonly PopupHit<T>[],
): PopupHit<T>[] {
  const seen = new Set<string>();
  const out: PopupHit<T>[] = [];
  for (const hit of hits) {
    const key = featureKey(hit.feature);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(hit);
  }
  return out;
}