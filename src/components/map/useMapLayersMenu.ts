import { useEffect, type RefObject } from 'react';

/** Close the layers menu on outside pointer and Escape. */
export function useMapLayersMenu(open: boolean, onOpenChange: (open: boolean) => void, anchorRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!anchorRef.current?.contains(event.target as Node)) onOpenChange(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onOpenChange(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [anchorRef, onOpenChange, open]);
}