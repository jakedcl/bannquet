'use client';

import { Suspense, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { SiteFooter } from '@/components/hub/SiteFooter';
import { TopBar } from '@/components/hub/TopBar';
import { HomeScreenTip } from '@/components/ui/HomeScreenTip';
import { LoadEntrance } from '@/components/ui/LoadEntrance';
import { RouteMotion } from '@/components/ui/RouteMotion';
import type { AccountNav } from '@/contexts/AccountContext';
import { APPROVAL_WAIT } from '@/lib/membership';

/** Full site chrome, omitted on `/embed/*` routes (portfolio iframe hosts). */
export function SiteChrome({
  account,
  pending,
  showHomeScreenTip,
  menuAlerts,
  children,
}: {
  account: AccountNav;
  pending: boolean;
  showHomeScreenTip: boolean;
  menuAlerts?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? '';
  const embed = pathname === '/embed' || pathname.startsWith('/embed/');

  if (embed) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar account={account} menuAlerts={menuAlerts} />
      <HomeScreenTip show={showHomeScreenTip} />
      {pending ? (
        <p className="pending-banner panel rounded-none border-x-0 bg-surface-gray px-4 py-2 text-center text-sm font-bold text-ink">
          {APPROVAL_WAIT}
        </p>
      ) : null}
      <Suspense fallback={null}>
        <RouteMotion />
      </Suspense>
      <LoadEntrance />
      <main className="route-stage flex-1 bg-page">{children}</main>
      <SiteFooter account={account} />
    </div>
  );
}