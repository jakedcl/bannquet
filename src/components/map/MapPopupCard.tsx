import Link from 'next/link';
import { Tag } from '@/components/hub/Button';
import type { MapPopupModel, PopupLink } from '@/lib/maps/popup-model';

function linkNode(link: PopupLink) {
  const inner = (
    <>
      <span className="block font-bold">{link.label}</span>
      {link.note ? <span className="block text-caption text-ink-2">{link.note}</span> : null}
    </>
  );
  const cls = 'block min-h-11 border-t border-hairline px-3 py-2 text-meta text-ink no-underline';
  return link.external ? (
    <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>
  ) : (
    <Link key={link.href} href={link.href} className={cls}>{inner}</Link>
  );
}

/**
 * The one popup every map uses: what it is, the number that matters (with Measured, Forecast or Predicted and its
 * age), a few facts, the source credit, and links to related things on the site.
 */
export function MapPopupCard({ model, onClose }: { model: MapPopupModel; onClose?: () => void }) {
  const { reading } = model;
  return (
    <article className="hub w-[min(320px,calc(100vw-24px))] max-h-[var(--card-max,420px)] overflow-y-auto overflow-x-hidden rounded-panel bg-surface text-ink shadow-panel ring-1 ring-ink/10">
      <header className="flex items-start gap-2 px-3 pb-2 pt-3">
        <div className="min-w-0 flex-1">
          <p className="text-caption font-bold uppercase tracking-label text-ink-2">{model.kindLabel}</p>
          <h2 className="text-body font-bold leading-tight [overflow-wrap:anywhere]">{model.title}</h2>
          {model.subtitle ? <p className="mt-0.5 text-meta text-ink-2">{model.subtitle}</p> : null}
        </div>
        {onClose ? (
          <button type="button" onClick={onClose} aria-label="Close" className="-m-1 flex h-11 w-11 shrink-0 items-center justify-center text-ink-2">
            <span aria-hidden="true" className="text-title leading-none">×</span>
          </button>
        ) : null}
      </header>

      {model.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={model.photoUrl} alt={model.title} className="aspect-[4/3] w-full object-cover" />
      ) : null}

      {reading ? (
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
      ) : null}

      {model.details && model.details.length > 0 ? (
        <ul className="space-y-0.5 px-3 pb-2 text-meta">
          {model.details.map((line) => <li key={line}>{line}</li>)}
        </ul>
      ) : null}

      {model.note ? <p className="px-3 pb-2 text-caption text-ink-2">{model.note}</p> : null}

      {model.links.map(linkNode)}

      {model.source ? (
        <p className="border-t border-hairline px-3 py-2 text-caption text-ink-2">
          Source:{' '}
          {model.source.href ? (
            <a href={model.source.href} target="_blank" rel="noopener noreferrer" className="underline">{model.source.name}</a>
          ) : model.source.name}
        </p>
      ) : null}
    </article>
  );
}
