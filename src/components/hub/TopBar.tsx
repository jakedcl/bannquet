'use client';

import { Suspense, useEffect, useId, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { signOutAction } from '@/app/sign-in/actions';
import { SubmitButton } from '@/components/ui/SubmitButton';
import {
  MENU_SECTIONS,
  menuAccordionLinks,
  menuAccountLinks,
  linkOn,
  siteHubId,
  type MenuSection,
  type NavAccount,
} from '@/lib/sections';
import { HeaderBackButton } from '@/components/ui/HeaderBackButton';
import { Icon, IconBadge } from '@/components/icons/Icon';
import { iconForHref } from '@/lib/icons/page-icons';
import { MAP_HUB_HREF } from '@/lib/maps/map-types';
import { Avatar } from './Avatar';
import { HeaderSectionNav } from './HeaderSectionNav';
import { HeaderPlaceSearch } from './HeaderPlaceSearch';
import { buttonClass } from './Button';
import { MenuAlertsBanner } from '@/components/conditions/MenuAlertsBanner';
import { MenuCommandSearchTrigger } from '@/components/search/MenuCommandSearchTrigger';
import { ChevronIcon, CloseIcon } from './Icons';

export type BarAccount = (NonNullable<NavAccount> & {
  displayName: string | null;
  avatarUrl?: string | null;
  pendingCount?: number;
}) | null;

function subscribe() {
  return () => {};
}

function PendingBadge({ count }: { count?: number }) {
  if (!count) return null;
  return (
    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-danger-bright px-1.5 text-tag font-bold text-on-dark">
      {count}
    </span>
  );
}

/** The top bar: logo, the Conditions tabs and place search (desktop), the map icon, your picture (opens Community) and the menu button. */
export function TopBar({ account, menuAlerts }: { account: BarAccount; menuAlerts?: ReactNode }) {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const hub = siteHubId(pathname, account);

  return (
    <header className="site-header hub-bar fixed inset-x-0 top-0 z-50 bg-surface-sunken text-ink" style={{ height: 'var(--bar-h)' }}>
      <div className="mx-auto flex h-full w-full max-w-6xl items-center gap-2 max-[400px]:gap-1 px-3.5 max-[400px]:px-3 sm:px-6">
        <Suspense fallback={null}>
          <HeaderBackButton />
        </Suspense>
        <Link href="/" aria-label="Bannquet home" className="ui-press flex min-h-11 shrink-0 items-center">
          <Image src="/logo.png" alt="BANNQUET" width={398} height={114} priority unoptimized className="header-logo !h-[40px] max-[400px]:!h-[34px]" />
        </Link>
        <Suspense fallback={null}>
          <HeaderSectionNav />
        </Suspense>
        <Suspense fallback={null}>
          <HeaderPlaceSearch />
        </Suspense>
        <div className="ml-auto flex shrink-0 items-center gap-2 max-sm:gap-0">
          <Link
            href={MAP_HUB_HREF}
            aria-label="Map"
            title="Map"
            aria-current={hub === 'map' ? 'page' : undefined}
            className={`ui-press flex h-11 w-11 items-center justify-center rounded-control text-ink max-[340px]:hidden ${hub === 'map' ? 'bg-yellow' : ''}`}
          >
            <Icon name="map" className="h-6 w-6" strokeWidth={2} />
          </Link>
          {account ? (
            <Link
              href="/community"
              aria-label="Community"
              title="Community"
              aria-current={hub === 'community' ? 'page' : undefined}
              className={`ui-press flex min-h-11 min-w-11 items-center justify-center rounded-control ${hub === 'community' ? 'bg-yellow' : ''} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light`}
            >
              <Avatar name={account.displayName ?? account.handle ?? 'Member'} src={account.avatarUrl} size={34} />
            </Link>
          ) : (
            <Link href="/sign-in" className={`${buttonClass('yellow', 'sm')} max-md:min-h-11 max-[400px]:!px-3`}>
              Sign in
            </Link>
          )}
          <button
          type="button"
          onClick={() => setOpenOn(pathname)}
          aria-label="Menu"
          aria-expanded={open}
          className="ui-press relative flex h-11 w-11 items-center justify-center rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light"
        >
          <span className="flex w-6 flex-col items-end justify-center gap-1.5" aria-hidden="true">
            <span className="block h-0.5 w-6 bg-ink" />
            <span className="block h-0.5 w-5 bg-ink" />
            <span className="block h-0.5 w-4 bg-ink" />
          </span>
          {account?.pendingCount ? (
            <span className="absolute -right-0.5 -top-0.5"><PendingBadge count={account.pendingCount} /></span>
          ) : null}
        </button>
        </div>
      </div>
      {open ? (
        <Suspense fallback={null}>
          <MenuPanel
            account={account}
            pathname={pathname}
            menuAlerts={menuAlerts}
            onClose={() => setOpenOn(null)}
          />
        </Suspense>
      ) : null}
    </header>
  );
}

function MenuChevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 12 12"
      aria-hidden="true"
      className={`h-3 w-3 shrink-0 text-brown-light transition-transform duration-[var(--duration-menu)] ease-soft motion-reduce:transition-none ${open ? 'rotate-90' : ''}`}
    >
      <path d="M4 2 L8 6 L4 10" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function MenuSectionAccordion({
  section,
  pathname,
  search,
  expanded,
  onToggle,
  onNavigate,
  panelId,
}: {
  section: MenuSection;
  pathname: string;
  search: string;
  expanded: boolean;
  onToggle: () => void;
  onNavigate: () => void;
  panelId: string;
}) {
  const links = menuAccordionLinks(section);
  const inSection =
    linkOn(pathname, search, section.href)
    || section.links.some((link) => linkOn(pathname, search, link.href))
    || links.some((link) => linkOn(pathname, search, link.href));

  return (
    <li className="menu-section-block">
      <button
        type="button"
        className={`menu-section-toggle ui-row-press flex min-h-14 w-full items-center gap-2.5 px-3 py-2 text-left ${inSection && !expanded ? 'bg-yellow-soft' : ''}`}
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <RowBadge href={section.href} />
        <span className="t-headline min-w-0 flex-1 text-ink">{section.label}</span>
        <MenuChevron open={expanded} />
      </button>
      <div id={panelId} className="collapse-body" data-open={expanded ? 'true' : 'false'}>
        <div className="min-h-0 overflow-hidden">
          <div className="flex flex-wrap gap-1.5 px-3 pb-3 pt-0.5">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={onNavigate}
                aria-current={linkOn(pathname, search, link.href) ? 'page' : undefined}
                className="chip !min-h-8 gap-1.5 !text-tag"
              >
                <ChipIcon href={link.href} />
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </li>
  );
}

/**
 * The menu: every page is here, either as a main row or as a link under
 * its section. Opens over the page from the right.
 */
function MenuPanel({
  account,
  pathname,
  menuAlerts,
  onClose,
}: {
  account: BarAccount;
  pathname: string;
  menuAlerts?: ReactNode;
  onClose: () => void;
}) {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const searchParams = useSearchParams();
  const search = searchParams.toString() ? `?${searchParams.toString()}` : '';
  const baseId = useId();
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const toggleSection = (href: string) => {
    setExpandedSections((prev) => ({ ...prev, [href]: !prev[href] }));
  };

  if (!ready) return null;
  const accountLinks = menuAccountLinks(account);
  return createPortal(
    <div className="hub-bar fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="Menu">
      <button type="button" aria-label="Close menu" onClick={onClose} className="ui-fade-in absolute inset-0 bg-black/40" />
      <div className="ui-sheet-in absolute inset-y-0 right-0 flex w-full max-w-md flex-col overflow-y-auto bg-page shadow-bar">
        <div className="page-hero flex items-center gap-3 px-4 py-3.5">
          <h2 className="page-hero-title min-w-0 flex-1">Menu</h2>
          <button type="button" onClick={onClose} aria-label="Close menu" className={buttonClass('gray', 'icon')}>
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2 px-4 pb-3 pt-1">
          {menuAlerts ? (
            <MenuAlertsBanner onClose={onClose}>{menuAlerts}</MenuAlertsBanner>
          ) : null}
          <MenuCommandSearchTrigger onMenuClose={onClose} />
        </div>

        <nav aria-label="Main" className="space-y-4 px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] pt-2">
          <section className="panel">
            <h3 className="panel-bar">Go to</h3>
            <ul className="ui-list">
              {MENU_SECTIONS.map((section, index) => {
                const grouped = section.links.length > 0;
                if (!grouped) {
                  return (
                    <li key={section.href}>
                      <MenuRow
                        href={section.href}
                        title={section.label}
                        current={linkOn(pathname, search, section.href)}
                        onNavigate={onClose}
                      />
                    </li>
                  );
                }
                const panelId = `${baseId}-section-${index}`;
                return (
                  <MenuSectionAccordion
                    key={section.href}
                    section={section}
                    pathname={pathname}
                    search={search}
                    expanded={expandedSections[section.href] === true}
                    onToggle={() => toggleSection(section.href)}
                    onNavigate={onClose}
                    panelId={panelId}
                  />
                );
              })}
            </ul>
          </section>

          {account ? (
            <section className="panel">
              <h3 className="panel-bar">You</h3>
              <ul className="ui-list">
                {accountLinks.map((link) => (
                  <li key={link.href}>
                    <MenuRow
                      href={link.href}
                      title={link.label}
                      subtitle={link.note}
                      current={pathname === link.href}
                      trailing={link.href === '/admin' ? <PendingBadge count={account.pendingCount} /> : null}
                      onNavigate={onClose}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {account ? (
            <form action={signOutAction}>
              <SubmitButton unstyled pendingLabel="Signing out…" className={buttonClass('gray', 'full')}>
                Log out
              </SubmitButton>
            </form>
          ) : (
            <div className="flex flex-col gap-2">
              <Link href="/sign-in" onClick={onClose} className={buttonClass('yellow', 'full')}>
                Sign in
              </Link>
              <Link href="/sign-up" onClick={onClose} className={buttonClass('gray', 'full')}>
                Make an account
              </Link>
            </div>
          )}
        </nav>
      </div>
    </div>,
    document.body,
  );
}

/** The page's icon tile at the start of a menu row. */
function RowBadge({ href }: { href: string }) {
  const name = iconForHref(href);
  return name ? <IconBadge name={name} size="sm" /> : null;
}

/** A small icon inside a menu chip. */
function ChipIcon({ href }: { href: string }) {
  const name = iconForHref(href);
  return name ? <Icon name={name} className="h-4 w-4 shrink-0 text-brand" strokeWidth={2} /> : null;
}

function MenuRow({
  href,
  title,
  subtitle,
  current,
  trailing,
  onNavigate,
}: {
  href: string;
  title: string;
  subtitle?: string;
  current: boolean;
  trailing?: React.ReactNode;
  onNavigate: () => void;
}) {
  const activeClass = current ? 'bg-yellow-soft' : '';
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={current ? 'page' : undefined}
      className={`ui-row-press flex min-h-14 items-center gap-2.5 px-3 py-2 no-underline ${activeClass}`}
    >
      <RowBadge href={href} />
      <span className="min-w-0 flex-1">
        <span className="t-headline block text-ink">{title}</span>
        {subtitle ? <span className="block text-caption text-ink-2">{subtitle}</span> : null}
      </span>
      {trailing}
      <ChevronIcon className="h-3 w-2 shrink-0 text-brown-light" />
    </Link>
  );
}