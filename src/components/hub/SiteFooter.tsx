import Image from 'next/image';
import Link from 'next/link';
import { FOOTER_NAV_LINKS, settingsHref, type NavAccount } from '@/lib/sections';
import { buttonClass } from './Button';

/** Site footer: brand, hub links, Sources, and account / Sign in. */
export function SiteFooter({ account }: { account: NavAccount }) {
  return (
    <footer className="site-footer mt-auto border-t border-hairline bg-surface-cream">
      <div className="site-footer__inner mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Link href="/" className="font-heading text-sm font-bold uppercase tracking-wide text-brand no-underline">
              Bannquet
            </Link>
            <p className="mt-1.5 text-caption leading-snug text-ink-2">
              Weather, maps, fishing, and trip posts for Northeast hiking.
            </p>
          </div>
          <div className="shrink-0">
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
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <nav aria-label="Site" className="min-w-0">
            <ul className="flex flex-wrap gap-x-5">
              {FOOTER_NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="footer-link">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <a
            className="footer-mark"
            href="https://dcldev.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Site by DCL Dev"
          >
            <Image src="/by-dcldev.png" alt="" width={70} height={50} />
          </a>
        </div>
      </div>
    </footer>
  );
}