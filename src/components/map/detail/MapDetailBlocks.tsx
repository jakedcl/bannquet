'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Tag, buttonClass } from '@/components/hub/Button';
import { MapPopupCornerForecast } from '@/components/map/MapPopupCornerForecast';
import type { PopupAt } from '@/lib/maps/popup-grid-forecast-chip';
import { MapDetailWebcamEmbed } from '@/components/map/detail/MapDetailWebcamEmbed';
import type { MapPopupModel, PopupLink } from '@/lib/maps/popup-model';

export function DetailLinkRow({ link }: { link: PopupLink }) {
  const inner = (
    <>
      <span className="block font-bold">{link.label}</span>
      {link.note ? <span className="block text-caption text-ink-2">{link.note}</span> : null}
    </>
  );
  const cls = 'block min-h-11 border-t border-hairline px-3 py-2 text-meta text-ink no-underline';
  return link.external ? (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>
  ) : (
    <Link href={link.href} className={cls}>{inner}</Link>
  );
}

export function MapDetailHeader({
  kindLabel,
  title,
  subtitle,
  onClose,
}: {
  kindLabel: string;
  title: string;
  subtitle?: string;
  onClose?: () => void;
}) {
  return (
    <header className="flex items-start gap-2 px-3 pb-2 pt-3">
      <div className="min-w-0 flex-1">
        <p className="text-caption font-bold uppercase tracking-label text-ink-2">{kindLabel}</p>
        <h2 className="text-body font-bold leading-tight [overflow-wrap:anywhere]">{title}</h2>
        {subtitle ? <p className="mt-0.5 text-meta text-ink-2">{subtitle}</p> : null}
      </div>
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-m-1 flex h-11 w-11 shrink-0 items-center justify-center text-ink-2"
        >
          <span aria-hidden="true" className="text-title leading-none">×</span>
        </button>
      ) : null}
    </header>
  );
}

export function MapDetailReading({ reading }: { reading: NonNullable<MapPopupModel['reading']> }) {
  return (
    <div className="flex items-end justify-between gap-3 px-3 pb-2">
      <div>
        <p className="text-title font-bold leading-none tabular-nums">{reading.value}</p>
        {reading.label ? <p className="mt-1 text-caption text-ink-2">{reading.label}</p> : null}
      </div>
      <div className="text-right">
        <Tag kind={reading.tag === 'Measured' ? 'green' : 'outline'}>{reading.tag}</Tag>
        {reading.age ? <p className="mt-1 text-caption text-ink-2">{reading.age}</p> : null}
      </div>
    </div>
  );
}

export function MapDetailBody({
  model,
  forecastAt,
  onClose,
  pageHref,
  footer,
}: {
  model: MapPopupModel;
  forecastAt: PopupAt | null;
  onClose?: () => void;
  pageHref?: string | null;
  footer?: ReactNode;
}) {
  const openHref = pageHref ?? model.links.find((link) => link.kind === 'page')?.href ?? null;

  return (
  <article className="flex min-h-0 flex-col overflow-x-hidden text-ink">
      <MapDetailHeader
        kindLabel={model.kindLabel}
        title={model.title}
        subtitle={model.subtitle}
        onClose={onClose}
      />

      {model.webcamId ? <MapDetailWebcamEmbed key={model.webcamId} webcamId={model.webcamId} /> : null}

      {model.webcamId ? null : model.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={model.photoUrl} alt={model.title} className="aspect-[4/3] w-full object-cover" />
      ) : null}

      {model.reading ? <MapDetailReading reading={model.reading} /> : null}

      {model.details && model.details.length > 0 ? (
        <ul className="space-y-0.5 px-3 pb-2 text-meta">
          {model.details.map((line) => <li key={line}>{line}</li>)}
        </ul>
      ) : null}

      {model.note ? <p className="px-3 pb-2 text-caption text-ink-2">{model.note}</p> : null}

      {openHref ? (
        <div className="px-3 pb-3">
          <Link href={openHref} className={buttonClass('yellow', 'sm')}>
            Open full page
          </Link>
        </div>
      ) : null}

      {model.links.filter((link) => link.href !== openHref).map((link) => (
        <DetailLinkRow key={link.href} link={link} />
      ))}

      {forecastAt ? <MapPopupCornerForecast lat={forecastAt.lat} lng={forecastAt.lng} /> : null}

      {model.source ? (
        <p className="border-t border-hairline px-3 py-2 text-caption text-ink-2">
          Source:{' '}
          {model.source.href ? (
            <a href={model.source.href} target="_blank" rel="noopener noreferrer" className="underline">
              {model.source.name}
            </a>
          ) : (
            model.source.name
          )}
        </p>
      ) : null}

      {footer}
    </article>
  );
}