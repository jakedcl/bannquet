import { Suspense, type ReactNode } from 'react';
import { WeatherLoading } from '@/components/mountain-weather/WeatherLoading';

export function PlaceTabStream<T>({
  label,
  data,
  children,
}: {
  label: string;
  data: Promise<T>;
  children: (data: T) => ReactNode;
}) {
  return (
    <Suspense fallback={<WeatherLoading label={label} />}>
      <Resolved data={data}>{children}</Resolved>
    </Suspense>
  );
}

async function Resolved<T>({ data, children }: { data: Promise<T>; children: (data: T) => ReactNode }) {
  return children(await data);
}