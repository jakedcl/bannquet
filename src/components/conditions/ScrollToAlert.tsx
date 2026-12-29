'use client';

import { useEffect } from 'react';

/** Brings the linked alert into view once the streamed list is on the page (a plain #hash fires too early). */
export function ScrollToAlert({ rowId }: { rowId: string }) {
  useEffect(() => {
    const row = document.getElementById(rowId);
    if (!row) return;
    row.scrollIntoView({ block: 'center' });
    row.focus({ preventScroll: true });
  }, [rowId]);
  return null;
}
