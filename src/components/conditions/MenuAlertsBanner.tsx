'use client';

import type { ReactNode } from 'react';

/** Closes the menu when the user follows the alerts strip link. */
export function MenuAlertsBanner({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  return (
    <div
      className="px-4"
      onClick={(event) => {
        if ((event.target as HTMLElement).closest('a')) onClose();
      }}
    >
      {children}
    </div>
  );
}