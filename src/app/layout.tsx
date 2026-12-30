import { SiteChrome } from '@/components/layout/SiteChrome';
import { ConditionsAlertsStripView } from '@/components/conditions/ConditionsAlertsStripView';
import { readConditionsAlertsStripModel } from '@/lib/conditions/conditions-alerts-strip-data';
import { getViewer } from '@/app/sign-in/actions';
import { countPendingMembers } from '@/lib/auth/members';
import { Arimo } from 'next/font/google';
import './globals.css';
import Providers from './providers';

/** Stands in for Helvetica where it is not installed (Android, Windows, Linux). Not preloaded, so other devices never fetch it. */
const arimo = Arimo({ subsets: ['latin'], variable: '--font-arimo', display: 'swap', preload: false });

export const dynamic = 'force-dynamic';

export const metadata = {
  metadataBase: new URL('https://www.bannquet.com'),
  title: { default: 'Bannquet', template: '%s · Bannquet' },
  description: 'Weather, a trail map, fishing conditions, and a hiking crew’s peaks, posts and photos for the Northeast',
  appleWebApp: {
    capable: true,
    title: 'BANNQUET',
    statusBarStyle: 'default',
  },
  icons: {
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport = {
  themeColor: '#ffffff',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const viewer = await getViewer();
  const pendingCount = viewer?.role === 'admin' ? await countPendingMembers() : 0;
  const account = viewer
    ? {
        handle: viewer.handle,
        displayName: viewer.displayName,
        avatarUrl: viewer.avatarUrl,
        role: viewer.role,
        pendingCount,
      }
    : null;

  const pending = viewer?.role === 'pending';
  const menuAlertsModel = await readConditionsAlertsStripModel();

  return (
    <html lang="en" className={arimo.variable} suppressHydrationWarning>
      <body className={pending ? 'has-pending' : undefined}>
        <Providers account={account}>
          <SiteChrome
            account={account}
            pending={pending}
            showHomeScreenTip={Boolean(viewer && !viewer.homeScreenTipSeenAt)}
            menuAlerts={menuAlertsModel ? <ConditionsAlertsStripView model={menuAlertsModel} /> : undefined}
          >
            {children}
          </SiteChrome>
        </Providers>
      </body>
    </html>
  );
}
