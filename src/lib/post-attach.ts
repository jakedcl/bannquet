export const ATTACH_KINDS = ['pin', 'route', 'photo'] as const;
export type AttachRefKind = (typeof ATTACH_KINDS)[number];

export type AttachCatalogItem = {
  kind: AttachRefKind;
  id: string;
  label: string;
  href: string;
  thumb: string | null;
  photoUrl?: string | null;
  photoThumbUrl?: string | null;
  ownerId: string | null;
  ownerName: string;
};

export function isAttachRefKind(value: string): value is AttachRefKind {
  return (ATTACH_KINDS as readonly string[]).includes(value);
}