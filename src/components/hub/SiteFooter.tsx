import Link from 'next/link';
import { FOOTER_NAV_LINKS, settingsHref, type NavAccount } from '@/lib/sections';
import { buttonClass } from './Button';

/** One wrapping row: section links, then Sources, then the account or Sign in button. */
export function SiteFooter({ account }: { account: NavAccount }) {
  return (
    <footer className="site-footer border-t-[var(--border-control)] border-hairline bg-surface-gray px-4 py-6">
      <nav aria-label="Site" className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-3 gap-y-2">
        {FOOTER_NAV_LINKS.map((item) => (
          <Link key={item.href} href={item.href} className="footer-link">
            {item.label}
          </Link>
        ))}
        <Link href="/sources" className="footer-link">
          Sources
        </Link>
        {account ? (
          <Link href={settingsHref(account)} className={buttonClass('gray', 'sm')}>
            {account.handle ? account.handle : 'Account'}
          </Link>
        ) : (
          <Link href="/sign-in" className={buttonClass('yellow', 'sm')}>
            Sign in
          </Link>
        )}
      </nav>
    </footer>
  );
}
