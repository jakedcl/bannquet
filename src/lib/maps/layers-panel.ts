import type { ReactNode } from 'react';
import type { BasemapId } from '@/lib/maps/map';
import type { MapLegendGroupId, MapLegendToggle } from '@/lib/maps/objects/types';
import { WEATHER_STATION_SUBGROUPS } from '@/lib/maps/objects/weather-legend';

export type PanelLegendToggle = MapLegendToggle & {
  /** Indent under a group header (sub-toggle). */
  sub?: boolean;
};

export type MapLayersLegendSection = {
  id: string;
  label: string;
  toggles: PanelLegendToggle[];
  collapsible?: boolean;
  defaultOpen?: boolean;
};

export type MapLayersPanelModel = {
  basemapOptions: readonly BasemapId[];
  activeBasemap: BasemapId;
  legendSections: MapLayersLegendSection[];
  legendTitle?: string;
  footer?: ReactNode;
  loadingIds?: ReadonlySet<MapLegendGroupId>;
};

/** Flat community / simple lists. */
export function flatLegendSection(
  id: string,
  label: string,
  toggles: MapLegendToggle[],
): MapLayersLegendSection {
  return { id, label, toggles, collapsible: toggles.length > 6, defaultOpen: true };
}

/** Fishing / backcountry grouped menus. */
export function groupedLegendSections(
  groups: Array<{ group: string; label: string; toggles: MapLegendToggle[] }>,
): MapLayersLegendSection[] {
  return groups.map((group, index) => ({
    id: group.group,
    label: group.label,
    collapsible: true,
    defaultOpen: index === 0,
    toggles: group.toggles.map((toggle, rowIndex) => ({
      ...toggle,
      sub: rowIndex > 0,
    })),
  }));
}

/** Weather flat toggles → collapsible station group + one main section. */
export function weatherLegendPanelSections(toggles: MapLegendToggle[]): MapLayersLegendSection[] {
  const main: PanelLegendToggle[] = [];
  const stationMaster = toggles.find((row) => row.id === 'stations');
  const stationSubs: PanelLegendToggle[] = [];

  for (const toggle of toggles) {
    if (toggle.id === 'stations') continue;
    if (toggle.id.startsWith('station:')) {
      stationSubs.push({ ...toggle, sub: true });
      continue;
    }
    main.push(toggle);
  }

  const sections: MapLayersLegendSection[] = [];
  if (main.length > 0) {
    sections.push({
      id: 'weather-layers',
      label: 'Weather layers',
      collapsible: main.length > 8,
      defaultOpen: true,
      toggles: main,
    });
  }

  if (stationMaster) {
    sections.push({
      id: 'weather-stations',
      label: 'Stations',
      collapsible: true,
      defaultOpen: true,
      toggles: [{ ...stationMaster }, ...stationSubs],
    });
  }

  if (sections.length === 0 && toggles.length > 0) {
    sections.push(flatLegendSection('weather-all', 'Layers', toggles));
  }

  return sections;
}

export function stationSubgroupIds(): string[] {
  return WEATHER_STATION_SUBGROUPS.map((row) => row.id);
}