'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { iconForHref } from '@/lib/icons/page-icons';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  headerActiveHref,
  headerDropdownLinks,
  headerSectionFor,
  HEADER_NAV_LINKS,
  pathOn,
  type NavAccount,
  type NavLink,
} from '@/lib/sections';
import { ChevronIcon } from './Icons';

type OpenState = { id: string; path: string } | null;

const HOVER_OPEN_MS = 120;
const HOVER_CLOSE_MS = 250;

/**
 * One header section: the label links to the section page, the chevron opens a
 * disclosure list of its subpages. A section with no subpages is a plain link.
 */
function SectionDropdown({
  item,
  variant,
  pathname,
  openId,
  setOpen,
}: {
  item: NavLink;
  variant: 'desktop' | 'mobile';
  pathname: string;
  openId: string | null;
  setOpen: (id: string | null) => void;
}) {
  const links = headerDropdownLinks(item.href);
  const reactId = useId();
  const id = `${variant}:${item.href}`;
  const panelId = `${reactId}-panel`;
  const open = openId === id;
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLUListElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openedByHover = useRef(false);
  const focusFirst = useRef<'first' | 'last' | null>(null);
  const desktop = variant === 'desktop';
  const active = pathOn(pathname, item.href);
  const activeHref = headerActiveHref(pathname, '', links);

  const clearTimer = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  };

  const items = useCallback(
    () => Array.from(panelRef.current?.querySelectorAll<HTMLAnchorElement>('a') ?? []),
    [],
  );

  useEffect(() => clearTimer, []);

  useEffect(() => {
    if (!open) return;
    if (focusFirst.current) {
      const list = items();
      (focusFirst.current === 'first' ? list[0] : list[list.length - 1])?.focus();
      focusFirst.current = null;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, items, setOpen]);

  if (links.length === 0) {
    return (
      <Link href={item.href} aria-current={active ? 'page' : undefined} className="header-nav-link">
        {item.label}
      </Link>
    );
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(null);
      triggerRef.current?.focus();
      return;
    }
    const fromTrigger = event.target === triggerRef.current;
    if (fromTrigger && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      focusFirst.current = event.key === 'ArrowDown' ? 'first' : 'last';
      if (open) {
        const list = items();
        (focusFirst.current === 'first' ? list[0] : list[list.length - 1])?.focus();
        focusFirst.current = null;
      } else {
        setOpen(id);
      }
      return;
    }
    if (!open || fromTrigger) return;
    const list = items();
    const index = list.indexOf(event.target as HTMLAnchorElement);
    if (index < 0) return;
    let next: number | null = null;
    if (event.key === 'ArrowDown') next = (index + 1) % list.length;
    else if (event.key === 'ArrowUp') next = (index - 1 + list.length) % list.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = list.length - 1;
    if (next !== null) {
      event.preventDefault();
      list[next]?.focus();
    }
  };

  const onToggle = () => {
    clearTimer();
    if (open && !openedByHover.current) setOpen(null);
    else setOpen(id);
    openedByHover.current = false;
  };

  const onPointerEnter = (event: React.PointerEvent) => {
    if (!desktop || event.pointerType !== 'mouse') return;
    clearTimer();
    if (open) return;
    hoverTimer.current = setTimeout(() => {
      openedByHover.current = true;
      setOpen(id);
    }, HOVER_OPEN_MS);
  };

  const onPointerLeave = (event: React.PointerEvent) => {
    if (!desktop || event.pointerType !== 'mouse') return;
    clearTimer();
    if (!open) return;
    hoverTimer.current = setTimeout(() => {
      if (!wrapRef.current?.contains(document.activeElement)) setOpen(null);
    }, HOVER_CLOSE_MS);
  };

  const labelClass = desktop
    ? 'header-nav-link !pr-1'
    : 'header-nav-link min-w-0 flex-1 !px-1 !text-tag !tracking-normal max-[400px]:!px-0.5';

  return (
    <div
      ref={wrapRef}
      onKeyDown={onKeyDown}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      className={`flex h-full min-w-0 items-center md:relative ${desktop ? 'relative' : 'static'}`}
    >
      <Link
        href={item.href}
        aria-current={active && !activeHref ? 'page' : undefined}
        className={`${labelClass}${active && activeHref ? ' underline underline-offset-[3px]' : ''}`}
      >
        <span className="truncate">{item.label}</span>
      </Link>
      <button
        ref={triggerRef}
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${item.label} pages`}
        className="ui-press flex min-h-11 min-w-7 max-[400px]:min-w-6 shrink-0 items-center justify-center rounded-control text-on-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow"
      >
        <ChevronIcon
          className={`h-3 w-2 transition-transform duration-[var(--duration-menu)] ease-soft motion-reduce:transition-none ${open ? '-rotate-90' : 'rotate-90'}`}
        />
      </button>
      <ul
        ref={panelRef}
        id={panelId}
        aria-label={`${item.label} pages`}
        className={
          open
            ? `ui-fade-in absolute top-full z-10 max-h-[calc(100dvh-var(--bar-h)-1rem)] overflow-y-auto rounded-panel border border-hairline bg-surface py-1 text-ink shadow-panel ${
                desktop ? 'left-0 w-56' : 'inset-x-3.5'
              }`
            : 'hidden'
        }
      >
        {links.map((link) => {
          const current = link.href === activeHref;
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={current ? 'page' : undefined}
                className={`ui-row-press flex min-h-11 items-center gap-2.5 px-3 text-body no-underline ${current ? 'bg-yellow-soft font-bold' : ''}`}
              >
                <LinkIcon href={link.href} />
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Header section dropdowns. Desktop (md and up) shows all four sections (Mountains, Fishing, Map, Community);
 * below md only the section the page belongs to is shown.
 */
export function HeaderSectionNav({ account }: { account: NavAccount }) {
  const pathname = usePathname();
  const [openState, setOpenState] = useState<OpenState>(null);
  const openId = openState && openState.path === pathname ? openState.id : null;
  const setOpen = useCallback(
    (id: string | null) => setOpenState(id ? { id, path: pathname } : null),
    [pathname],
  );
  const current = headerSectionFor(pathname, account);

  return (
    <>
      <nav aria-label="Main sections" className="hidden h-full min-w-0 flex-1 items-center justify-center gap-1 md:flex">
        {HEADER_NAV_LINKS.map((item) => (
          <SectionDropdown key={item.href} item={item} variant="desktop" pathname={pathname} openId={openId} setOpen={setOpen} />
        ))}
      </nav>
      {current ? (
        <nav aria-label="Current section" className="flex h-full min-w-0 flex-1 items-center md:hidden">
          <SectionDropdown item={current} variant="mobile" pathname={pathname} openId={openId} setOpen={setOpen} />
        </nav>
      ) : null}
    </>
  );
}

function LinkIcon({ href }: { href: string }) {
  const name = iconForHref(href);
  return name ? <Icon name={name} className="h-5 w-5 shrink-0 text-brand" /> : <span className="w-5 shrink-0" aria-hidden="true" />;
}
