import { permanentRedirect } from 'next/navigation';

export default function LegacyAvalancheHubPage() {
  permanentRedirect('/weather/snow#avalanche');
}