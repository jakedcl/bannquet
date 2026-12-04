import { useEffect } from 'react';

/** Close the layers menu on outside pointer and Escape. The button and the panel both carry `data-map-layers`. */
export function useMapLayersMenu(open: boolean, onOpenChange: (open: boolean) => void) {
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!(event.target as Element | null)?.closest?.('[data-map-layers]')) onOpenChange(false);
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
  }, [onOpenChange, open]);
}
