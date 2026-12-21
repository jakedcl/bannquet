import { permanentRedirect } from 'next/navigation';
import { conditionsTabHref } from '@/lib/conditions/hub-paths';

export const dynamic = 'force-dynamic';

/** Legacy snow hub URL → Conditions Snow tab. */
export default function WeatherSnowRedirect() {
  permanentRedirect(conditionsTabHref('snow'));
}