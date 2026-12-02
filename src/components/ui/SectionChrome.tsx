'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useAccount } from '@/contexts/AccountContext';
import { chipClass } from '@/components/hub/Button';
import { linkOn, matchSection } from '@/lib/sections';

/** Brown section strip on community pages (Posts, Photos, Chat, …). */
export function SectionChrome() {
  const pathname = usePathname();
  const search = useSearchParams();
  const account = useAccount();
  const query = search.toString();
  const section = matchSection(pathname, query, account);
  const showNav = section?.id === 'community';
  const navRef = useRef<HTMLElement>(null);
  const links = section?.links.filter((link) => link.href !== '/community') ?? [];

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const root = document.documentElement;
    const set = () => root.style.setProperty('--sub-h', `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty('--sub-h');
    };
  }, [showNav]);

  if (!showNav || links.length === 0) return null;

  return (
    <nav
      ref={navRef}
      aria-label="Community sections"
      className="section-nav sticky z-40 w-full border-b-[var(--border-control)] border-brown-dark bg-grad-brown"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-start gap-1.5 px-3 py-2">
        {links.map((item) => {
          const active = linkOn(pathname, query, item.href);
          return (
            <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined} className={chipClass(active)}>
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}