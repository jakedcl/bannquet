'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { CloseIcon } from '@/components/hub/Icons';
import { buttonClass } from '@/components/hub/Button';
import { ImageCaption } from '@/components/mountain-weather/kit';
import { MapRemoteImage } from '@/components/mountain-weather/MapRemoteImage';
import { OfficialMapDropdownCard } from '@/components/mountain-weather/OfficialMapDropdownCard';
import { THUMB_CARD_CLASS, THUMB_MEDIA_CLASS, THUMB_TITLE_CLASS } from '@/components/mountain-weather/smart-card/ThumbGrid';
import { ThumbRow } from '@/components/mountain-weather/smart-card/ThumbRow';
import type { MapsSectionProps } from '@/lib/mountain-weather/map-types';
import {
  placeRadarSnowStripTiles,
  type PlaceRadarSnowStripTile,
} from '@/lib/mountain-weather/place-radar-snow-strip-tiles';

function StripThumb({
  tile,
  onOpen,
  caption = true,
}: {
  tile: PlaceRadarSnowStripTile;
  onOpen: () => void;
  caption?: boolean;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        aria-label={tile.title}
        className={THUMB_CARD_CLASS}
      >
        <div className={THUMB_MEDIA_CLASS}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={tile.imageUrl} alt="" className="h-full w-full object-cover object-center" />
        </div>
        {caption ? <p className={`px-2 py-1.5 ${THUMB_TITLE_CLASS}`}>{tile.title}</p> : <span className="sr-only">{tile.title}</span>}
      </button>
    </li>
  );
}

function ModalBody({ tile }: { tile: PlaceRadarSnowStripTile }) {
  if (tile.kind === 'official-map') {
    return (
      <div className="max-h-[min(70vh,42rem)] overflow-y-auto px-3 pb-4">
        <OfficialMapDropdownCard card={tile.card} compactHonestPrint />
      </div>
    );
  }

  const pageUrl = tile.kind === 'radar-loop' ? tile.sourcePageUrl : tile.pageUrl;
  const httpOk = true;

  return (
    <div className="space-y-2 px-3 pb-4">
      <MapRemoteImage src={tile.imageUrl} alt={tile.title} expectedOk={httpOk} />
      <ImageCaption label={tile.validLabel} href={tile.pageUrl} prefix={tile.kind === 'nohrsc-depth' ? 'Model run' : 'Valid'} />
      <p className="text-xs">
        <a href={pageUrl} className="font-bold underline" target="_blank" rel="noopener noreferrer">
          {tile.kind === 'nohrsc-depth' ? 'NOHRSC source ›' : 'Source page ›'}
        </a>
      </p>
    </div>
  );
}

export function PlaceRadarSnowMapsStrip({ data, place }: MapsSectionProps) {
  const tiles = placeRadarSnowStripTiles(data, place);
  return <RadarTiles tiles={tiles} />;
}

export function FeaturedRadar({ tile }: { tile: PlaceRadarSnowStripTile }) {
  return <RadarTiles tiles={[tile]} featured />;
}

function RadarTiles({ tiles, featured = false }: { tiles: PlaceRadarSnowStripTile[]; featured?: boolean }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<PlaceRadarSnowStripTile | null>(null);

  const close = useCallback(() => {
    dialogRef.current?.close();
    setActive(null);
  }, []);

  const open = useCallback((tile: PlaceRadarSnowStripTile) => {
    setActive(tile);
    requestAnimationFrame(() => dialogRef.current?.showModal());
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => setActive(null);
    dialog.addEventListener('close', onClose);
    return () => dialog.removeEventListener('close', onClose);
  }, []);

  if (!tiles.length) return null;

  return (
    <>
      {featured ? (
        <ul className="grid min-w-0">
          <StripThumb tile={tiles[0]} onOpen={() => open(tiles[0])} caption={false} />
        </ul>
      ) : (
        <section id="radar" className="scroll-mt-20 border-b border-hairline pb-2.5">
          <div className="flex items-start justify-between gap-2 px-2.5 py-2 sm:px-3">
            <h3 className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">Radar &amp; snowfall maps</h3>
            <Link
              href="/weather/radar"
              className="ui-press flex h-9 w-9 shrink-0 items-center justify-center rounded-control text-ink"
              aria-label="All radars"
              title="All radars"
            >
              <Icon name="more" className="h-5 w-5" />
            </Link>
          </div>
          <ThumbRow label="Radar and snowfall maps">
            {tiles.map((tile) => (
              <StripThumb key={tile.id} tile={tile} onOpen={() => open(tile)} />
            ))}
          </ThumbRow>
        </section>
      )}

      <dialog
        ref={dialogRef}
        aria-label={active?.title ?? 'Map preview'}
        className="dialog max-w-3xl"
        onClick={(event) => {
          if (event.target === dialogRef.current) close();
        }}
      >
        <div className="panel-bar !py-1.5">
          <h2 className="min-w-0 flex-1 text-sm font-bold leading-snug">{active?.title ?? 'Map'}</h2>
          <button type="button" aria-label="Close" className={buttonClass('gray', 'icon')} onClick={close}>
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
        {active ? <ModalBody tile={active} /> : null}
      </dialog>
    </>
  );
}