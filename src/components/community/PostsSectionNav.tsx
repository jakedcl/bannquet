import { Switcher } from '@/components/hub/Switcher';

export function PostsSectionNav({ section }: { section: 'posts' | 'photos' }) {
  return (
    <Switcher
      label="Posts section"
      value={section}
      items={[
        { id: 'posts', label: 'Posts', href: '/posts' },
        { id: 'photos', label: 'Photos', href: '/photos' },
      ]}
      className="mb-4"
    />
  );
}