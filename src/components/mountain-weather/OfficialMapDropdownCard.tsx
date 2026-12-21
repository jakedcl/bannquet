'use client';

import { useCallback, useState, useTransition } from 'react';
import { MapProductHonestPrint } from '@/components/mountain-weather/MapProductHonestPrint';
import { MapRemoteImage } from '@/components/mountain-weather/MapRemoteImage';
import { ImageCaption } from '@/components/mountain-weather/kit';
import type { OfficialMapCard, ResolvedMapVariant } from '@/lib/mountain-weather/official-maps/types';
import { OFFICE_DROPDOWN_LABELS, type ErhWfo } from '@/lib/mountain-weather/official-maps/wfo';

function optionLabel(card: OfficialMapCard, key: string, resolved: ResolvedMapVariant): string {
  if (card.picker?.type === 'office') {
    const code = key.toUpperCase() as ErhWfo;
    return OFFICE_DROPDOWN_LABELS[code] ?? key;
  }
  if (card.picker?.type === 'period') {
    const labels = resolved.periodOptionLabels ?? card.periodOptionLabels;
    return labels?.[key] ?? `Rank ${key} (time not published)`;
  }
  return key;
}

export function OfficialMapDropdownCard({
  card,
  wholeUsTag,
  emphasizeSource,
  compactHonestPrint,
}: {
  card: OfficialMapCard;
  wholeUsTag?: boolean;
  /** Snow section: make issuing office obvious at a glance. */
  emphasizeSource?: boolean;
  compactHonestPrint?: boolean;
}) {
  const [variant, setVariant] = useState(card.selectedVariant);
  const [resolved, setResolved] = useState<ResolvedMapVariant>(card.resolved);
  const [pending, startTransition] = useTransition();

  const onChange = useCallback(
    (next: string) => {
      setVariant(next);
      startTransition(async () => {
        const params = new URLSearchParams({ productId: card.product.id, variant: next });
        const res = await fetch(`/api/weather/official-map-variant?${params}`);
        if (!res.ok) return;
        const body = (await res.json()) as ResolvedMapVariant;
        setResolved(body);
      });
    },
    [card.product.id],
  );

  const hasPicker = Boolean(card.picker && card.pickerOptions.length > 1);

  return (
    <figure className="space-y-2 rounded-sm border border-hairline bg-white/60 p-3">
      <figcaption className="space-y-2">
        {emphasizeSource ? (
          <p className="text-xs font-bold uppercase tracking-wide text-ink-2">{resolved.operator}</p>
        ) : null}
        <p className="text-sm font-bold leading-snug">
          {card.product.title}
          {wholeUsTag || card.product.wholeUs ? (
            <span className="ml-1.5 text-xs font-bold uppercase tracking-wide text-ink-2">Whole US</span>
          ) : null}
        </p>
        {hasPicker ? (
          <label className="block">
            <span className="sr-only">Choose variant for {card.product.title}</span>
            <select
              className="min-h-12 w-full rounded-sm border border-hairline bg-white px-3 text-sm font-bold"
              value={variant}
              disabled={pending}
              onChange={(e) => onChange(e.target.value)}
            >
              {card.pickerOptions.map((key) => (
                <option key={key} value={key}>
                  {optionLabel(card, key, resolved)}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <MapProductHonestPrint resolved={resolved} compact={compactHonestPrint} />
      </figcaption>
      <a href={resolved.pageUrl} className="block min-h-12" target="_blank" rel="noopener noreferrer">
        <MapRemoteImage src={resolved.imageUrl} alt={card.product.title} expectedOk={resolved.httpOk} />
      </a>
      <ImageCaption label={resolved.lastModifiedEt} href={resolved.pageUrl} prefix="Last updated" />
      <p className="text-xs">
        <a href={resolved.pageUrl} className="font-bold underline" target="_blank" rel="noopener noreferrer">
          Official product page ›
        </a>
      </p>
    </figure>
  );
}

export function OfficialMapStaticCard({ card }: { card: OfficialMapCard }) {
  return <OfficialMapDropdownCard card={card} />;
}