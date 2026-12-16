import { notFound, permanentRedirect } from 'next/navigation';
import {
  getMountainSection,
  getMountainState,
  isMountainStateSlug,
  resolveMountainStateSlug,
} from '@/lib/mountain-weather/places';
import { mountainWeatherPath, type MountainStateCode } from '@/lib/mountain-weather/slugs';

export default async function LegacyMountainSectionPage({
  params,
}: {
  params: Promise<{ state: string; section: string }>;
}) {
  const { state: stateParam, section: sectionId } = await params;
  if (!isMountainStateSlug(stateParam)) notFound();
  const stateCode = resolveMountainStateSlug(stateParam);
  if (!stateCode) notFound();
  const stateEntry = getMountainState(stateCode);
  const section = getMountainSection(stateCode, sectionId);
  if (!stateEntry || !section) notFound();
  permanentRedirect(mountainWeatherPath(stateCode as MountainStateCode, sectionId));
}