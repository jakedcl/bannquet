import { Switcher } from '@/components/hub/Switcher';

export function PinsSectionNav({ section }: { section: 'pins' | 'routes' }) {
  return (
    <Switcher
      label="Pins section"
      value={section}
      items={[
        { id: 'pins', label: 'Pins', href: '/pins' },
        { id: 'routes', label: 'Routes', href: '/routes' },
      ]}
      className="mb-4"
    />
  );
}