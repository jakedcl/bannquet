'use client';

import { NavHistory } from '@/components/ui/NavHistory';
import { CommandSearchDialog } from '@/components/search/CommandSearchDialog';
import { CommandSearchProvider } from '@/components/search/CommandSearchContext';
import { AccountProvider, type AccountNav } from '@/contexts/AccountContext';
import { RegionProvider } from '@/contexts/RegionContext';

export default function Providers({
  account,
  children,
}: {
  account: AccountNav;
  children: React.ReactNode;
}) {
  return (
    <AccountProvider account={account}>
      <RegionProvider>
        <CommandSearchProvider>
          <NavHistory />
          <CommandSearchDialog />
          {children}
        </CommandSearchProvider>
      </RegionProvider>
    </AccountProvider>
  );
} 