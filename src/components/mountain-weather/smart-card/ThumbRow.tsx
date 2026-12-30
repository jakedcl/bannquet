'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

export function ThumbRow({ label, children }: { label: string; children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    const row = list.current;
    if (!row) return;
    const update = () => setMore(row.scrollWidth - row.clientWidth - row.scrollLeft > 1);
    const observer = new ResizeObserver(update);
    observer.observe(row);
    row.addEventListener('scroll', update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      row.removeEventListener('scroll', update);
    };
  }, [children]);

  return (
    <div className="place-thumb-row" data-more={more}>
      <ul ref={list} aria-label={label} tabIndex={0}>{children}</ul>
    </div>
  );
}
