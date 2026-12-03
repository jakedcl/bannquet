import Link from 'next/link';
import { unstable_cache } from 'next/cache';
import PageWrapper from '@/components/ui/PageWrapper';
import WeatherTicker from '@/components/ui/WeatherTicker';
import { Card } from '@/components/hub/Card';
import { PageHero } from '@/components/hub/PageHero';
import { SmallPhotoImage } from '@/components/ui/SmallPhotoImage';
import { HomeTiles } from '@/components/home/HomeTiles';
import { WeatherGlanceList } from '@/components/weather/WeatherGlanceList';
import { isDatabaseConfigured } from '@/db';
import { listGalleryPhotos, type GalleryPhoto } from '@/lib/gallery';
import { getMountainPlace } from '@/lib/mountain-weather/places';
import { hubGlanceFromBaseline, type HubGlance } from '@/lib/mountain-weather/hub-glance';
import { readNwsGridBaseline } from '@/lib/mountain-weather/readers/nws-grid-baseline';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';

export const dynamic = 'force-dynamic';

const SUMMITS = [
  ['ny', 'adirondack-high-peaks', 'mount-marcy'],
  ['nh', 'presidential-range', 'mount-washington'],
  ['vt', 'northern-greens', 'mount-mansfield'],
  ['me', 'baxter-state-park', 'katahdin'],
] as const;

async function loadSummits(): Promise<HubGlance[]> {
  const now = new Date();
  const rows = await Promise.all(
    SUMMITS.map(async ([state, section, id]) => {
      const place = getMountainPlace(state, section, id);
      if (!place) return null;
      const result = await readNwsGridBaseline(place);
      return hubGlanceFromBaseline(result, { title: place.name, href: mountainWeatherPath(state, section, id) }, now);
    }),
  );
  return rows.filter((row): row is HubGlance => row !== null);
}

/**
 * The newest photos for the home strip, read from the database at most every
 * 10 minutes however many people (or crawlers) visit, so the home page does not
 * keep the database awake. A failed read is not cached. Empty without a database.
 */
const readRecentPhotos = unstable_cache(
  async (): Promise<GalleryPhoto[]> => {
    const gallery = await listGalleryPhotos({ handle: null, before: null });
    return gallery.photos.slice(0, 12);
  },
  ['home-recent-photos-v1'],
  { revalidate: 600, tags: ['home-photos'] },
);

async function loadRecentPhotos(): Promise<GalleryPhoto[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    return await readRecentPhotos();
  } catch {
    return [];
  }
}

/** Home: a hero, live conditions, summits, short cuts to the map and fishing, and recent photos. */
export default async function HomePage() {
  const [summits, photos] = await Promise.all([loadSummits(), loadRecentPhotos()]);

  return (
    <PageWrapper>
      <PageHero photo title="Bannquet" subtitle="Northeast peaks, weather, maps and fishing." />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <WeatherTicker />

        <Card title="Summit forecast" action={<Link href="/weather/forecast" className="-my-2 inline-flex min-h-11 items-center no-underline">Forecasts ›</Link>} padded={false}>
          <WeatherGlanceList items={summits} />
        </Card>

        <HomeTiles />

        {photos.length > 0 ? (
          <Card title="Recent photos" action={<Link href="/photos" className="-my-2 inline-flex min-h-11 items-center no-underline">Gallery ›</Link>}>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
              {photos.map((photo) => (
                <Link key={photo.id} href={`/photos/${photo.id}`} className="panel block aspect-square">
                  <SmallPhotoImage url={photo.url} thumbUrl={photo.thumbUrl} alt={photo.caption ?? 'Photo'} width={160} height={160} className="h-full w-full object-cover" />
                </Link>
              ))}
            </div>
          </Card>
        ) : null}
      </div>
    </PageWrapper>
  );
}
