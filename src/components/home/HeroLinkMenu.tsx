'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { buttonClass, chipClass } from '@/components/hub/Button';
import { visibleLinks, type HomeAction } from '@/lib/sections';

/** Home hero control: a large green button, with an optional chip list in a collapse. */
export function HeroLinkMenu({ action }: { action: HomeAction }) {
  const links = visibleLinks(action.links);
  const panelId = useId();
  const [open, setOpen] = useState(false);

  if (links.length === 0) {
    return (
      <Link href={action.href} className={buttonClass('green', 'lg', 'w-full')}>
        {action.label}
      </Link>
    );
  }

  return (
    <div className="min-w-0">
      <div className="flex min-w-0 gap-1">
        <Link href={action.href} className={buttonClass('green', 'lg', 'min-w-0 flex-1')}>
          {action.label}
        </Link>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className={buttonClass('green', 'lg', 'btn-icon shrink-0 !min-w-11')}
        >
          <span aria-hidden="true" className="text-xs leading-none">
            {open ? '▲' : '▼'}
          </span>
          <span className="sr-only">More {action.label} pages</span>
        </button>
      </div>
      <div id={panelId} className="collapse-body" data-open={open ? 'true' : 'false'}>
        <div className="min-h-0 overflow-hidden">
          <div className="flex flex-wrap gap-1.5 pt-2">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className={chipClass(false)}>
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}