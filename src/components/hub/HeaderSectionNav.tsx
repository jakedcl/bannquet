'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { headerTopPillId, TOP_PILL_NAV, type NavAccount } from '@/lib/sections';
import { Switcher } from './Switcher';

const INACTIVE_PILL = '__none__';

/** Desktop six-pill bar on the green header (mobile uses the hamburger menu). */
export function HeaderSectionNav({ account }: { account: NavAccount }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString() ? `?${searchParams.toString()}` : '';
  const active = headerTopPillId(pathname, search, account);

  return (
    <nav aria-label="Main sections" className="hidden min-w-0 flex-1 items-center justify-center md:flex">
      <Switcher
        label="Main sections"
        value={active ?? INACTIVE_PILL}
        className="switcher--banner w-full max-w-[42rem]"
        items={TOP_PILL_NAV.map((link) => ({
          id: link.id,
          label: link.label,
          href: link.href,
        }))}
      />
    </nav>
  );
}