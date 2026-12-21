import Link from 'next/link';
import { ALERTS_AVALANCHE_HREF } from '@/lib/conditions/hub-paths';
import { ChevronIcon } from '@/components/hub/Icons';
import { DangerBox, DANGER_NAMES } from '@/components/mountain-weather/kit';
import type { PlaceAvalancheData } from '@/lib/mountain-weather/read-place-avalanche';
import { avalancheBulletinIsLive, isGeneralAvalancheInformation } from '@/lib/mountain-weather/avalanche-display';

/**
 * Avalanche center status for a place, one row per center, linking to the
 * regional overview on the Alerts tab. Shown under NWS alerts on place pages while a forecast is issued.
 */
export function AvalancheStatus({
  data,
  snowHref,
  alertsHref = ALERTS_AVALANCHE_HREF,
  onlyIssued = false,
}: {
  data: PlaceAvalancheData | null;
  /** @deprecated Use the Alerts tab; `alertsHref` overrides when set. */
  snowHref?: string;
  alertsHref?: string;
  /** Hide centers with no issued forecast (off-season). */
  onlyIssued?: boolean;
}) {
  const href = snowHref ?? alertsHref;
  if (!data) return null;
  const centers = data.centers.filter((center) => {
    if (!center.data) return false;
    if (!onlyIssued) return true;
    return avalancheBulletinIsLive(center.status, center.data);
  });
  if (!centers.length) return null;
  return (
    <section aria-label="Avalanche center status" className="space-y-2">
      {centers.map((center) => {
        const product = center.data!;
        const active = avalancheBulletinIsLive(center.status, product);
        const general = isGeneralAvalancheInformation(product);
        const level = active && !general ? product.dangerLevel : null;
        const color =
          active && !general
            ? product.dangerBands.find((band) => band.dangerLevel === product.dangerLevel)?.color ?? null
            : null;
        const label = active
          ? general
            ? 'General information'
            : product.dangerLabel || (level && level > 0 ? DANGER_NAMES[level] : 'Active forecast')
          : 'No current forecast';
        return (
          <Link key={product.centerId} href={href} className="panel flex items-center gap-3 px-3.5 py-2.5 no-underline">
            <DangerBox level={level && level > 0 ? level : null} color={color} />
            <span className="min-w-0 flex-1">
              <span className="block font-heading text-meta font-bold uppercase [overflow-wrap:anywhere]">Avalanche: {label}</span>
              <span className="block text-caption text-ink-2">
                {product.centerId}
                {product.zoneName ? ` · ${product.zoneName}` : ''}
                {active && product.expiresTime
                  ? ` · until ${new Date(product.expiresTime).toLocaleString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric' })}`
                  : ''}
              </span>
              {!active ? <span className="block text-caption text-ink-2">No issued forecast does not mean low danger.</span> : null}
            </span>
            <ChevronIcon className="h-3 w-2 shrink-0 text-brown-light" />
          </Link>
        );
      })}
    </section>
  );
}
