import Link from 'next/link';
import { ConditionsCategorySwitcher } from '@/components/conditions/ConditionsCategorySwitcher';
import { Switcher } from '@/components/hub/Switcher';
import { placesHubFilterHref, webcamsHubHref } from '@/lib/conditions/hub-paths';
import type { ConditionsTab } from '@/lib/conditions/hub-query';
import { readPlacesTabKind, readPoiState } from '@/lib/conditions/hub-query';
import { parseStationsDisplayMode, stationsPageHref } from '@/lib/mountain-weather/stations-display';
import { parseStationsView } from '@/lib/mountain-weather/water-stations';

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parseWebcamsDisplay(raw?: string | string[]): 'list' | 'cards' | 'map' {
  const value = first(raw);
  if (value === 'cards' || value === 'map') return value;
  return 'list';
}

/** List | Map (or List | Cards | Map) for tabs that share a row with the alerts strip. */
export function ConditionsTabViewSwitcher({
  tab,
  search,
}: {
  tab: ConditionsTab;
  search: Record<string, string | string[] | undefined>;
}) {
  if (tab === 'stations') {
    const view = parseStationsView(search.kind);
    const display = parseStationsDisplayMode(search.display, view);
    const layoutValue = display === 'map' ? 'map' : display === 'cards' ? 'cards' : 'list';
    const layoutItems = [
      { id: 'list', label: 'List', href: stationsPageHref(view, 'list'), icon: 'list' as const },
      ...(view === 'cameras'
        ? [{ id: 'cards', label: 'Cards', href: stationsPageHref(view, 'cards'), icon: 'grid' as const }]
        : []),
      { id: 'map', label: 'Map', href: stationsPageHref(view, 'map'), icon: 'map' as const },
    ];
    return (
      <ConditionsCategorySwitcher
        label={view === 'cameras' ? 'Cameras' : 'Stations'}
        value={layoutValue}
        items={layoutItems}
        className="w-full sm:w-auto"
      />
    );
  }

  if (tab === 'places') {
    const view = first(search.view) === 'map' ? 'map' : 'list';
    const state = readPoiState(first(search.state));
    const kind = readPlacesTabKind(first(search.type), first(search.kind));
    const regionRaw = first(search.region)?.trim() ?? 'all';
    const region = regionRaw === 'all' || !regionRaw ? 'all' : regionRaw;
    return (
      <div className="flex w-full min-w-0 flex-col items-stretch gap-1 sm:w-auto sm:items-end">
        <Switcher
          label="Places view"
          value={view}
          className="w-full sm:w-auto"
          items={[
            { id: 'list', label: 'List', href: placesHubFilterHref(state, region, kind, {}), icon: 'list' },
            { id: 'map', label: 'Map', href: placesHubFilterHref(state, region, kind, { view: 'map' }), icon: 'map' },
          ]}
        />
        <Link href="/map" className="inline-flex min-h-8 items-center justify-center text-caption font-bold text-ink underline sm:justify-end">
          Open the full map
        </Link>
      </div>
    );
  }

  if (tab === 'webcams') {
    const display = parseWebcamsDisplay(search.display);
    return (
      <ConditionsCategorySwitcher
        label="Webcams"
        value={display}
        className="w-full sm:w-auto"
        items={[
          { id: 'list', label: 'List', href: webcamsHubHref('list'), icon: 'list' },
          { id: 'cards', label: 'Cards', href: webcamsHubHref('cards'), icon: 'grid' },
          { id: 'map', label: 'Map', href: webcamsHubHref('map'), icon: 'map' },
        ]}
      />
    );
  }

  return null;
}

export function conditionsTabHasViewSwitcher(tab: ConditionsTab): boolean {
  return tab === 'stations' || tab === 'places' || tab === 'webcams';
}