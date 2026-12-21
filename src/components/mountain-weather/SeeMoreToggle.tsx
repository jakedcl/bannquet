'use client';

import { useState, type ReactNode } from 'react';

/** Reveals hidden content behind a single flat "See more" control. */
export function SeeMoreToggle({
  moreLabel,
  children,
  hidden,
}: {
  moreLabel: string;
  hidden: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const hasHidden = Boolean(hidden);
  return (
    <>
      {children}
      {hasHidden && !open ? (
        <div className="border-t border-hairline px-2.5 py-2 sm:px-3">
          <button
            type="button"
            className="text-caption font-bold text-brand underline underline-offset-2"
            onClick={() => setOpen(true)}
          >
            {moreLabel}
          </button>
        </div>
      ) : null}
      {hasHidden && open ? hidden : null}
    </>
  );
}