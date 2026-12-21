import Link from 'next/link';
import { FOOTER_NAV_LINKS, settingsHref, type NavAccount } from '@/lib/sections';
import { buttonClass } from './Button';

/** Site footer: brand, hub links, Sources, and account / Sign in. */
export function SiteFooter({ account }: { account: NavAccount }) {
  return (
    <footer className="site-footer mt-auto border-t border-hairline bg-surface-cream">
      <div className="site-footer__inner mx-auto w-full max-w-3xl px-4 py-5 sm:py-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
          <div className="min-w-0 sm:max-w-[14rem]">
            <Link href="/" className="font-heading text-sm font-bold uppercase tracking-wide text-brand no-underline">
              Bannquet
            </Link>
            <p className="mt-1.5 text-caption leading-snug text-ink-2">
              Weather, maps, fishing, and trip posts for Northeast hiking.
            </p>
          </div>
          <nav aria-label="Site" className="min-w-0 flex-1">
            <ul className="flex flex-wrap gap-x-3 gap-y-1 sm:justify-end">
              {FOOTER_NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="footer-link">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="shrink-0 sm:pt-0.5">
            {account ? (
              <Link href={settingsHref(account)} className={buttonClass('gray', 'sm')}>
                {account.handle ? account.handle : 'Account'}
              </Link>
            ) : (
              <Link href="/sign-in" className={buttonClass('yellow', 'sm')}>
                Sign in
              </Link>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}