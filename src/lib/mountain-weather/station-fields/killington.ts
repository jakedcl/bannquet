import { parseKillington } from '@/lib/mountain-weather/readers/killington-report';
import type { ParsedStation, StationDetail, StationField } from './types';

/** One Killington sensor (picked by its name on the resort's page) as a station page. */
export function parseKillingtonStation(block: string, resortName: string): ParsedStation {
  const sensors = parseKillington(block);
  const sensor = sensors.find((s) => s.name === resortName);
  if (!sensor) throw new Error(`${resortName} is not in the resort's list right now`);
  const fields: StationField[] = [];
  const details: StationDetail[] = [
    { sourceKey: 'dor-sensor-name', label: 'Name on the resort page', value: sensor.name },
    { sourceKey: 'dor-sensor-note', label: 'About this reading', value: 'Killington lists a temperature for this spot. The page gives no time, no wind and no description of the sensor, so how old the number is cannot be known.' },
  ];
  if (sensor.elevationFt !== null) details.push({ sourceKey: 'dor-sensor-elevation', label: 'Elevation the resort lists', value: `${sensor.elevationFt.toLocaleString('en-US')} ft` });
  if (sensor.tempF !== null) fields.push({ sourceKey: 'dor-sensor-temp', label: 'Temperature', group: 'temperature', value: sensor.tempF, unit: '°F', primary: true });
  return { observedAt: null, fields, details, ignored: [] };
}
