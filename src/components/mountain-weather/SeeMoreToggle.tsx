'use client';

import { useState, type ReactNode } from 'react';

function SeeMoreButton({ label, onClick, flat }: { label: string; onClick: () => void; flat?: boolean }) {
  return (
    <div className={`px-2.5 sm:px-3 ${flat ? '' : 'border-t border-hairline py-2'}`}>
      <button
        type="button"
        className="text-caption font-bold text-brand underline underline-offset-2"
        onClick={onClick}
      >
        {label}
      </button>
    </div>
  );
}

/** Reveals hidden content behind a single flat "See more" control. */
export function SeeMoreToggle({
  moreLabel,
  children,
  hidden,
  flat = false,
}: {
  moreLabel: string;
  hidden: ReactNode;
  /** Without the rule above the button, under a row of cards. */
  flat?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const hasHidden = Boolean(hidden);
  return (
    <>
      {children}
      {hasHidden && !open ? (
        <SeeMoreButton label={moreLabel} onClick={() => setOpen(true)} flat={flat} />
      ) : null}
      {hasHidden && open ? hidden : null}
    </>
  );
}

/** A table whose last rows sit behind "See more". They open in the same table, so columns stay lined up. */
export function SeeMoreTable({
  className,
  head,
  rows,
  hiddenRows,
  moreLabel,
}: {
  className?: string;
  head: ReactNode;
  rows: ReactNode;
  hiddenRows: ReactNode;
  moreLabel: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className="overflow-x-auto">
        <table className={className}>
          {head}
          <tbody>{rows}</tbody>
          {hiddenRows && open ? <tbody>{hiddenRows}</tbody> : null}
        </table>
      </div>
      {hiddenRows && !open ? <SeeMoreButton label={moreLabel} onClick={() => setOpen(true)} /> : null}
    </div>
  );
}
