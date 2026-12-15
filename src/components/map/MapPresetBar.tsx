'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { MAP_PRESET_LINKS } from '@/lib/maps/map-types';
import { MAP_PRESET_QUERY_PARAM, isMapPresetId } from '@/lib/maps/map-presets';

/** Quick layer presets on the unified map page. */
export function MapPresetBar({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const active = searchParams.get(MAP_PRESET_QUERY_PARAM);
  const activeId = active && isMapPresetId(active) ? active : null;

  const sizeClass = compact
    ? 'min-w-0 px-0.5 py-1.5 text-[0.625rem] leading-tight tracking-normal'
    : 'px-3 py-2 text-caption tracking-wide';

  return (
    <div
      className={compact ? 'grid min-w-0 w-full grid-cols-4 gap-0.5' : 'flex flex-wrap gap-2'}
      role="group"
      aria-label="Map presets"
    >
      {MAP_PRESET_LINKS.map((preset) => {
        const on = activeId === preset.id;
        return (
          <button
            key={preset.id}
            type="button"
            className={
              on
                ? `rounded-control bg-surface-green font-bold uppercase text-ink-on-green ${sizeClass}`
                : `rounded-control border border-hairline bg-surface-cream font-bold uppercase text-ink ${sizeClass}`
            }
            aria-pressed={on}
            onClick={() => {
              const params = new URLSearchParams(searchParams.toString());
              params.set(MAP_PRESET_QUERY_PARAM, preset.id);
              router.replace(`/map?${params.toString()}`, { scroll: false });
            }}
          >
            {preset.label}
          </button>
        );
      })}
    </div>
  );
}