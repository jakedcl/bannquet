import type { ReactNode } from 'react';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';
import { Notice } from '@/components/hub/Notice';

/** Consistent suspense fallback for directory tables fed by live weather or fishing data. */
export function DirectoryAsyncFallback({ label }: { label: string }) {
  return <WeatherLoading label={label} />;
}

/** Inline empty copy when a filtered directory has no rows. */
export function DirectoryEmpty({ children }: { children: ReactNode }) {
  return <Notice>{children}</Notice>;
}