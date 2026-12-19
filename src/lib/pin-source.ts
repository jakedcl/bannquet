export type PinSourceBucket = 'imported' | 'member';

export function pinSourceBucket(source: string | null | undefined): PinSourceBucket {
  return source ? 'imported' : 'member';
}

export function pinSourceFacetLabel(bucket: PinSourceBucket): string {
  return bucket === 'imported' ? 'Imported' : 'Member-made';
}