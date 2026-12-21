import type { FieldGroup } from '@/lib/mountain-weather/station-fields/types';

/** Compact sections inside the unified readings panel (several parser groups may share one). */
export const STATION_READING_SECTIONS: Array<{ id: string; title: string; groups: FieldGroup[] }> = [
  { id: 'temperature', title: 'Temperature', groups: ['temperature'] },
  { id: 'wind', title: 'Wind', groups: ['wind'] },
  { id: 'moisture_pressure', title: 'Humidity & pressure', groups: ['moisture', 'pressure'] },
  { id: 'precip_snow', title: 'Precip & snow', groups: ['precipitation', 'snow'] },
  { id: 'soil_other', title: 'Soil & other', groups: ['soil', 'road', 'sun', 'other'] },
];