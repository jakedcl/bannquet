import { Button } from '@/components/hub/Button';
import { Notice } from '@/components/hub/Notice';
import { IconBadge } from '@/components/icons/Icon';

const COPY = {
  post: { line: 'No posts yet.', href: '/upload?kind=post', label: 'Write a post' },
  route: { line: 'No routes yet.', href: '/upload?kind=route', label: 'Add a route' },
  pin: { line: 'No pins yet.', href: '/upload?kind=pin', label: 'Add a pin' },
  photo: { line: 'No photos yet.', href: '/upload?kind=photo', label: 'Add photos' },
} as const;

export function ProfileEmptyTab({ kind }: { kind: keyof typeof COPY }) {
  const item = COPY[kind];
  return (
    <Notice action={<Button href={item.href} kind="yellow">{item.label}</Button>}>
      <span className="flex items-center gap-3">
        <IconBadge name={kind} tone="cream" />
        {item.line}
      </span>
    </Notice>
  );
}