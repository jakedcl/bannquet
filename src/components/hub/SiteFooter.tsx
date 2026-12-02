import Link from 'next/link';
import { FOOTER_NAV_LINKS, settingsHref, type NavAccount } from '@/lib/sections';
import { buttonClass } from './Button';

export function SiteFooter({ account }: { account: NavAccount }) {
  return (
    <footer className="site-footer border-t-[var(--border-control)] border-hairline bg-surface-gray px-4 py-6">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
        <nav aria-label="Site" className="flex flex-wrap gap-x-3 gap-y-2">
          {FOOTER_NAV_LINKS.map((item) => (
            <Link key={item.href} href={item.href} className="footer-link">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-3">
          {account ? (
            <Link href={settingsHref(account)} className={buttonClass('gray', 'sm')}>
              {account.handle ? account.handle : 'Account'}
            </Link>
          ) : (
            <Link href="/sign-in" className={buttonClass('yellow', 'sm')}>
              Sign in
            </Link>
          )}
          <Link href="/fishing/data-sources" className="footer-link">
            Fishing data sources
          </Link>
        </div>
      </div>
    </footer>
  );
}