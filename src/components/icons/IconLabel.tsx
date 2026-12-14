import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

/** A short label with its glyph in front, for table cells such as a pin's type or a route's activity. */
export function IconLabel({ icon, children }: { icon: IconName | null; children: ReactNode }) {
  if (!icon) return <>{children}</>;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <Icon name={icon} className="h-4 w-4 shrink-0 text-brand" strokeWidth={2} />
      {children}
    </span>
  );
}
