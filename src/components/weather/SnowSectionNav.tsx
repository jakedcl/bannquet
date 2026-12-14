import { Switcher } from '@/components/hub/Switcher';

export function SnowSectionNav({ section }: { section: 'snow' | 'avalanche' }) {
  return (
    <Switcher
      label="Snow section"
      value={section}
      items={[
        { id: 'snow', label: 'Snow', href: '/weather/snow' },
        { id: 'avalanche', label: 'Avalanche', href: '/weather/snow/avalanche' },
      ]}
      className="mb-4"
    />
  );
}