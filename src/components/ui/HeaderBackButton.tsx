'use client';

import { useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAccount } from '@/contexts/AccountContext';
import { allPeaks } from '@/lib/challenges';
import { canGoBackInApp, noteFallback } from '@/lib/nav-history';
import { pageTrail } from '@/lib/sections';

function peakName(pathname: string): string | null {
  const match = pathname.match(/^\/peaks\/([^/]+)$/);
  if (!match) return null;
  const slug = decodeURIComponent(match[1]);
  return allPeaks().find((peak) => peak.slug === slug)?.name ?? null;
}

/** Compact back control to the left of the logo when the page has a parent (not home). */
export function HeaderBackButton() {
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const account = useAccount();
  const peak = useMemo(() => peakName(pathname), [pathname]);
  const trail = pageTrail(pathname, search.toString(), account, peak);

  if (pathname === '/') return null;

  const arrow = (
    <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M12.5 4 L6.5 10 L12.5 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
    </svg>
  );

  return (
    <button
      type="button"
      className="ui-press flex min-h-11 shrink-0 items-center gap-0.5 rounded-control px-1.5 text-tag font-bold uppercase text-on-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow max-[400px]:px-1"
      aria-label="Back"
      onClick={() => {
        if (canGoBackInApp()) {
          router.back();
          return;
        }
        noteFallback(trail.parentHref);
        router.push(trail.parentHref);
      }}
    >
      {arrow}
      <span className="max-[400px]:sr-only">Back</span>
    </button>
  );
}