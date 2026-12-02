import { HOME_ACTIONS } from '@/lib/sections';
import { HeroLinkMenu } from './HeroLinkMenu';

/** Top-of-home section links (dropdowns reuse HeroLinkMenu). */
export function HomeHeroActions() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {HOME_ACTIONS.map((action) => (
        <HeroLinkMenu key={action.id} action={action} />
      ))}
    </div>
  );
}