import { permanentRedirect } from 'next/navigation';

/** Retired — sun/moon and tides live under Conditions (`/weather/sun-moon`, saltwater tides tab). */
export default async function LegacyForecastRedirect({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const raw = (await searchParams).view;
  const view = Array.isArray(raw) ? raw[0] : raw;
  if (view === 'sun') permanentRedirect('/weather/sun-moon');
  if (view === 'tides') permanentRedirect('/fishing/saltwater?view=tides');
  if (view === 'weather') permanentRedirect('/weather?now=alerts#bulletins');
  permanentRedirect('/weather');
}