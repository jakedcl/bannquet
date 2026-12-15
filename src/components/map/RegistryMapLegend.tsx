'use client';

import type { ReactNode } from 'react';
import { WeatherMapLegend, type WeatherMapLegendProps } from '@/components/weather/WeatherMapLegend';
import type { MapTypeId } from '@/lib/maps/map-types';
import { MapLegend, type MapLegendProps } from './MapLegend';

export type RegistryMapLegendCheckboxProps = MapLegendProps & {
  variant: 'checkbox';
  /** Registry map id (`backcountry`, `fishing`, `weather`, `community`). Rows must come from registry builders. */
  mapId: MapTypeId;
};

export type RegistryMapLegendWeatherProps = WeatherMapLegendProps & {
  variant: 'weather';
  mapId: 'weather';
};

export type RegistryMapLegendProps = RegistryMapLegendCheckboxProps | RegistryMapLegendWeatherProps;

/**
 * One legend UI for all four maps. Row data is built per map from `src/lib/maps/registry/` and the existing
 * `*-map-legend.ts` builders; this component only renders the shared shell and controls.
 */
export function RegistryMapLegend(props: RegistryMapLegendProps): ReactNode {
  if (props.variant === 'weather') {
    const rest: WeatherMapLegendProps = {
      sections: props.sections,
      onTogglePoint: props.onTogglePoint,
      onToggleStationType: props.onToggleStationType,
      onPickArea: props.onPickArea,
      onPickBackground: props.onPickBackground,
      radarLoop: props.radarLoop,
      onToggleRadarLoop: props.onToggleRadarLoop,
      notes: props.notes,
      errors: props.errors,
      open: props.open,
      onOpenChange: props.onOpenChange,
    };
    return <WeatherMapLegend {...rest} />;
  }
  const { variant: _checkboxVariant, ...checkboxProps } = props;
  void _checkboxVariant;
  return <MapLegend {...checkboxProps} />;
}