'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { MapDetailContent } from '@/components/map/detail/MapDetailContent';
import type { MapDetailPayload } from '@/lib/maps/map-detail-types';

const DRAWER_WIDTH = 'min(24rem, calc(100vw - var(--map-gap) * 2 - 5rem))';

export function MapDetailDrawer({
  open,
  phone,
  payloads,
  onClose,
  bottomInset = 0,
}: {
  open: boolean;
  phone: boolean;
  payloads: readonly MapDetailPayload[];
  onClose: () => void;
  bottomInset?: number;
}) {
  const titleId = useId();
  const sheetRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || payloads.length === 0) return null;

  const panel = (
    <MapDetailContent payloads={payloads} onClose={onClose} />
  );

  if (phone) {
    return (
      <MobileDetailSheet onClose={onClose} titleId={titleId} bottomInset={bottomInset} sheetRef={sheetRef}>
        {panel}
      </MobileDetailSheet>
    );
  }

  return (
    <aside
      aria-labelledby={titleId}
      className="map-detail-drawer pointer-events-none absolute inset-y-0 right-0 z-[var(--map-z-stack)] flex max-w-full items-stretch p-[var(--map-gap)]"
      style={{ width: DRAWER_WIDTH, paddingRight: 'calc(var(--map-gap) + var(--map-control-size) + var(--map-gap))' }}
    >
      <div className="pointer-events-auto flex min-h-0 w-full flex-col overflow-hidden rounded-panel bg-surface shadow-panel ring-1 ring-ink/10">
        <DrawerScrollFrame>
          <h2 id={titleId} className="sr-only">
            {payloads[0]!.model.title}
          </h2>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{panel}</div>
        </DrawerScrollFrame>
      </div>
    </aside>
  );
}

function MobileDetailSheet({
  children,
  onClose,
  titleId,
  bottomInset,
  sheetRef,
}: {
  children: ReactNode;
  onClose: () => void;
  titleId: string;
  bottomInset: number;
  sheetRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div
      ref={sheetRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="map-detail-sheet pointer-events-auto absolute inset-x-0 z-[calc(var(--map-z-sheet)+2)] flex max-h-[min(72dvh,32rem)] flex-col rounded-t-panel bg-surface shadow-panel ring-1 ring-ink/10"
      style={{ bottom: `max(${bottomInset}px, var(--map-sheet-h, 0px))` }}
    >
      <button
        type="button"
        aria-label="Close details"
        onClick={onClose}
        className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-ink-3"
      />
      <span id={titleId} className="sr-only">
        Map detail
      </span>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[max(env(safe-area-inset-bottom),0.5rem)]">
        {children}
      </div>
    </div>
  );
}

function DrawerScrollFrame({ children }: { children: ReactNode }) {
  return <div className="flex min-h-0 flex-1 flex-col">{children}</div>;
}