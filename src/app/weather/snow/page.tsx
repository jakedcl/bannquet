import { permanentRedirect } from 'next/navigation';
import { nowSubTabHref } from '@/lib/conditions/hub-paths';

export const dynamic = 'force-dynamic';

export default function WeatherSnowRedirect() {
  permanentRedirect(nowSubTabHref('snow'));
}