import type { PlaceAvalancheData } from '@/lib/mountain-weather/read-place-avalanche';
import { AvalancheSection } from '@/components/mountain-weather/AvalancheSection';

/** Snow tab avalanche panel: official MWAC / NY DEC (DECAF) bulletins when bound. */
export function SnowAvalancheBlock({ data }: { data: PlaceAvalancheData }) {
  return <AvalancheSection data={data} showAvg={false} hubOverview />;
}