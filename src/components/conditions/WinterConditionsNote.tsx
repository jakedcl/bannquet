import Link from 'next/link';
import { Card } from '@/components/hub/Card';
import { SNOW_AVALANCHE_LABEL } from '@/lib/sections';

/** Shown on the home hub in winter months — avalanche links stay off the Alerts tab. */
export function WinterConditionsNote() {
  const month = new Date().getMonth();
  const winter = month === 11 || month <= 2;
  if (!winter) return null;
  return (
    <Card title="Winter conditions" className="mb-4">
      <p className="text-sm text-ink-2">
        Mountain pages carry avalanche forecasts and snow readings.{' '}
        <Link href="/weather/snow" className="font-bold underline">
          {SNOW_AVALANCHE_LABEL}
        </Link>{' '}
        maps and links remain on mountain pages and under Snow guidance.
      </p>
    </Card>
  );
}