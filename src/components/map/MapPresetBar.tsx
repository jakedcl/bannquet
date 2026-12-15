'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { MAP_PRESET_LINKS } from '@/lib/maps/map-types';
import { MAP_PRESET_QUERY_PARAM, isMapPresetId } from '@/lib/maps/map-presets';

/** Quick layer presets on the unified map page. */
export function MapPresetBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const active = searchParams.get(MAP_PRESET_QUERY_PARAM);
  const activeId = active && isMapPresetId(active) ? active : null;

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Map presets">
      {MAP_PRESET_LINKS.map((preset) => {
        const on = activeId === preset.id;
        return (
          <button
            key={preset.id}
            type="button"
            className={
              on
                ? 'rounded-control bg-surface-green px-3 py-2 text-caption font-bold uppercase tracking-wide text-ink-on-green'
                : 'rounded-control border border-hairline bg-surface-cream px-3 py-2 text-caption font-bold uppercase tracking-wide text-ink'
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