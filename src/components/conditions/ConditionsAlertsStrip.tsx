import { readConditionsAlertsStripModel } from '@/lib/conditions/conditions-alerts-strip-data';
import { ConditionsAlertsStripView } from '@/components/conditions/ConditionsAlertsStripView';

/** Quiet when clear; one compact row when NWS or high-priority avalanche bulletins are active. */
export async function ConditionsAlertsStrip() {
  const model = await readConditionsAlertsStripModel();
  if (!model) return null;
  return <ConditionsAlertsStripView model={model} />;
}