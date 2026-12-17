import type { ReactNode } from 'react';

/** Minimal chrome for iframe embeds (no site header, nav, or footer). */
export default function EmbedLayout({ children }: { children: ReactNode }) {
  return <div className="embed-root min-h-[100dvh] bg-page">{children}</div>;
}