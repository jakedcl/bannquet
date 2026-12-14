'use client';

import { useState, type ReactNode } from 'react';
import { Icon } from '@/components/icons/Icon';

/** Profile tab ids that match a glyph: peaks, posts, routes, pins, photos. */
const TAB_ICONS = { peaks: 'peak', posts: 'post', routes: 'route', pins: 'pin', photos: 'photo' } as const;

export type ProfileTab = {
  id: string;
  label: string;
  content: ReactNode;
  show: boolean;
};

export function ProfileTabs({ tabs }: { tabs: ProfileTab[] }) {
  const visible = tabs.filter((tab) => tab.show);
  const [active, setActive] = useState(visible[0]?.id ?? '');
  const current = visible.find((tab) => tab.id === active) ?? visible[0];

  if (visible.length === 0) return null;

  return (
    <div className="space-y-4">
      <nav aria-label="Profile sections" className="flex flex-wrap gap-2 border-b border-hairline pb-2">
        {visible.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActive(tab.id)}
            aria-current={current?.id === tab.id ? 'true' : undefined}
            className={`inline-flex min-h-11 items-center gap-1.5 px-3 text-sm font-bold uppercase ${current?.id === tab.id ? 'bg-brand text-white' : 'underline'}`}
          >
            {tab.id in TAB_ICONS ? (
              <Icon name={TAB_ICONS[tab.id as keyof typeof TAB_ICONS]} className="h-4 w-4 shrink-0" strokeWidth={2} />
            ) : null}
            {tab.label}
          </button>
        ))}
      </nav>
      {current?.content}
    </div>
  );
}
