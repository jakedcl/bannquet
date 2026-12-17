'use client';

import { ReactNode } from 'react';

interface PageWrapperProps {
  children: ReactNode;
  className?: string;
  /** @deprecated Breadcrumbs moved to the header back button; leaf is unused. */
  leaf?: string | null;
}

export default function PageWrapper({ children, className = '' }: PageWrapperProps) {
  return (
    <div className={`page-frame mt-[var(--bar-h)] min-h-[calc(100dvh-var(--bar-h))] ${className}`}>
      {children}
    </div>
  );
}