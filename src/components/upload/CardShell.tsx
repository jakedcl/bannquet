'use client';

import type { ReactNode } from 'react';
import { Card } from '@/components/hub/Card';
import { Button, Tag } from '@/components/hub/Button';
import { CloseIcon } from '@/components/hub/Icons';
import { Icon, type IconName } from '@/components/icons/Icon';
import { cardProblems, type UploadCard } from '@/lib/upload/upload-items';

/** The frame every upload card shares: title bar, status, missing fields and its own Save. */
export function CardShell({
  card,
  icon,
  title,
  saveLabel,
  busy,
  onSave,
  onRemove,
  children,
}: {
  card: UploadCard;
  icon: IconName;
  title: ReactNode;
  saveLabel: string;
  busy: boolean;
  onSave: () => void;
  onRemove: () => void;
  children: ReactNode;
}) {
  const problems = card.status === 'saved' ? [] : cardProblems(card);
  const saving = card.status === 'saving';
  return (
    <Card
      title={
        <span className="flex min-w-0 items-center gap-2">
          <Icon name={icon} className="h-5 w-5 shrink-0" strokeWidth={2} />
          <span className="truncate">{title}</span>
        </span>
      }
      action={
        <span className="flex items-center gap-2">
          {card.status === 'saved' ? <Tag kind="green">Saved</Tag> : null}
          {saving ? <Tag kind="gray">Saving…</Tag> : null}
          {!saving ? (
            <button
              type="button"
              className="inline-flex min-h-11 min-w-11 items-center justify-center"
              aria-label={card.status === 'saved' ? 'Hide this card' : 'Remove this card'}
              onClick={onRemove}
            >
              <CloseIcon />
            </button>
          ) : null}
        </span>
      }
    >
      <div className="space-y-3">
        {children}
        {card.error ? <p className="text-sm font-bold text-danger">{card.error}</p> : null}
        {card.status !== 'saved' ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-ink-2">{problems.join(' ')}</p>
            <Button kind="green" disabled={busy || saving || problems.length > 0} onClick={onSave}>
              {saving ? 'Saving…' : saveLabel}
            </Button>
          </div>
        ) : null}
      </div>
    </Card>
  );
}

/** Label and control, stacked. */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-bold">{label}</span>
      {children}
    </label>
  );
}

export function formatWhen(iso: string | null): string | null {
  if (!iso) return null;
  const at = new Date(iso);
  if (!Number.isFinite(at.getTime())) return null;
  return at.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}
