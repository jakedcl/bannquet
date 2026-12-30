import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import type { MapImageAsset } from '@/lib/mountain-weather/map-types';
import { ImageCaption, SourceReceipt } from '@/components/mountain-weather/kit';

export function MapImageGrid({
  title,
  sourceUrl,
  images,
  refreshNote,
  flat = false,
}: {
  title: string;
  sourceUrl: string;
  images: MapImageAsset[];
  refreshNote: string;
  flat?: boolean;
}) {
  if (!images.length) return null;
  const grid = (
    <div className={`grid gap-3 ${images.length > 1 ? 'sm:grid-cols-2' : ''}`}>
      {images.map((img) => (
        <figure key={img.id} className="space-y-1">
          <figcaption className="text-xs font-bold">{img.label}</figcaption>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.url} alt={img.label} className="w-full border border-hairline bg-page" />
          <ImageCaption label={img.validTimeLabel} href={img.url} />
        </figure>
      ))}
    </div>
  );
  const receipt = (
    <SourceReceipt org={images[0].org} product={refreshNote} href={sourceUrl} linkLabel="Source page" />
  );
  if (flat) {
    return (
      <div className="space-y-2 px-2.5 py-2 sm:px-3 sm:py-2.5">
        {title ? (
          <p className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">{title}</p>
        ) : null}
        {grid}
        {receipt}
      </div>
    );
  }
  return (
    <CollapsibleSection title={title}>
      {grid}
      {receipt}
    </CollapsibleSection>
  );
}