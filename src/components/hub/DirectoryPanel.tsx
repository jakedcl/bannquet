import type { ReactNode } from 'react';
import { Card } from '@/components/hub/Card';

/** Raised content shell for directory and detail sections (tables, filters, map embeds). */
export function DirectoryPanel({
  title,
  children,
  padded = true,
  className = '',
}: {
  title?: ReactNode;
  children: ReactNode;
  padded?: boolean;
  className?: string;
}) {
  return (
    <Card title={title} padded={padded} className={`directory-panel ${className}`.trim()}>
      {children}
    </Card>
  );
}