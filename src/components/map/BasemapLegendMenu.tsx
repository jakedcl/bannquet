'use client';

import { chipClass } from '@/components/hub/Button';
import type { MapLegendGroupId, MapLegendToggle } from '@/lib/map-object/types';

type Group = {
  group: string;
  label: string;
  toggles: MapLegendToggle[];
};

type Props = {
  title: string;
  groups: Group[];
  onToggle: (id: MapLegendGroupId) => void;
};

/** Collapsible legend groups for fishing / backcountry basemaps (Layers menu section). */
export function BasemapLegendMenu({ title, groups, onToggle }: Props) {
  if (groups.length === 0) return null;
  return (
    <div className="mt-1 max-h-[min(52vh,20rem)] overflow-y-auto overscroll-contain border-t border-hairline pt-1">
      <p className="px-2 pb-1 text-caption font-bold uppercase text-ink-3">{title}</p>
      <div className="flex flex-col gap-1 px-0.5 pb-1">
        {groups.map((group, index) => (
          <details
            key={group.group}
            open={index === 0}
            className="rounded-panel border border-hairline bg-surface/50 px-1 py-0.5"
          >
            <summary className="cursor-pointer list-none px-1 py-0.5 text-caption font-bold uppercase text-ink [&::-webkit-details-marker]:hidden">
              {group.label}
            </summary>
            <div className="flex flex-col gap-0.5 pb-0.5 pt-0.5">
              {group.toggles.map((toggle, rowIndex) => (
                <button
                  key={toggle.id}
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={toggle.enabled}
                  onClick={() => onToggle(toggle.id)}
                  className={`${chipClass(toggle.enabled)} !min-h-9 justify-between text-left text-caption normal-case ${rowIndex > 0 ? 'ml-2 w-[calc(100%-0.5rem)]' : 'w-full'}`}
                >
                  <span className="truncate">{toggle.label}</span>
                  <span className="ml-2 shrink-0 tabular-nums">{toggle.count || '—'}</span>
                </button>
              ))}
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}