import Link from 'next/link';
import PageWrapper from '@/components/ui/PageWrapper';
import WeatherTicker from '@/components/ui/WeatherTicker';
import { Card } from '@/components/hub/Card';
import { PageHero } from '@/components/hub/PageHero';
import { ListGroup, ListRow } from '@/components/hub/ListRow';
import { SmallPhotoImage } from '@/components/ui/SmallPhotoImage';
import { HomeMapTile, RiversNowPanel } from '@/components/home/RiversNow';
import { WeekendPanel } from '@/components/home/WeekendPanel';
import { mainMountainHeadline, weekendDaysFromBaseline, type WeekendRow } from '@/lib/home-weekend';
import { loadHomeRecent } from '@/lib/home-recent';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { MAIN_PLACE_IDS } from '@/lib/mountain-weather/places-browser';
import { alertChipAt } from '@/lib/mountain-weather/place-alerts';
import { readNwsAlertsActiveNe } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import { readNwsGridBaseline } from '@/lib/mountain-weather/readers/nws-grid-baseline';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import type { PostSummary } from '@/lib/feed-posts';

export const dynamic = 'force-dynamic';

async function mainPlaces() {
  const all = await allMountainPlaces();
  return MAIN_PLACE_IDS.flatMap((id) => all.filter((place) => place.id === id).slice(0, 1));
}

/** The eight main mountains: NWS weekend forecast plus the active alert chip. Same cached reads the Mountains list uses. */
async function loadWeekend() {
  const places = await mainPlaces();
  const [alertsRead, baselines] = await Promise.all([
    readNwsAlertsActiveNe(),
    Promise.all(places.map((place) => readNwsGridBaseline(place))),
  ]);
  const alertsOk = alertsRead.status === 'ok' && Boolean(alertsRead.data);
  const features = alertsOk && alertsRead.data ? alertsRead.data.mapGeoJson.features : [];
  const rows: WeekendRow[] = places.map((place, i) => ({
    title: place.name,
    href: mountainWeatherPath(place.state, place.sectionId, place.id),
    days: weekendDaysFromBaseline(baselines[i]),
    alert: alertChipAt(features, place.lat, place.lng),
  }));
  return { rows, headline: mainMountainHeadline(alertsOk, features, places) };
}

function postByline(post: PostSummary): string {
  const date = new Date(post.createdAt);
  const when = Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const who = post.authorHandle ? `@${post.authorHandle}` : (post.authorName ?? '');
  return [who, when].filter(Boolean).join(' · ');
}

/** Home: how the main mountains look this weekend, rivers fishing now, what the crew posted, and the map. */
export default async function HomePage() {
  const [weekend, recent] = await Promise.all([loadWeekend(), loadHomeRecent()]);

  return (
    <PageWrapper>
      <PageHero photo title="Bannquet" subtitle="How the Northeast mountains look this weekend, and what the crew has been up to." />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <WeekendPanel headline={weekend.headline} rows={weekend.rows} />

        <WeatherTicker />

        <RiversNowPanel href="/fishing/freshwater" />

        {recent.photos.length > 0 ? (
          <Card icon="photo" title="Recent photos" action={<Link href="/photos" className="-my-2 inline-flex min-h-11 items-center no-underline">Gallery ›</Link>}>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
              {recent.photos.map((photo) => (
                <Link key={photo.id} href={`/photos/${photo.id}`} className="panel block aspect-square">
                  <SmallPhotoImage url={photo.url} thumbUrl={photo.thumbUrl} alt={photo.caption ?? 'Photo'} width={160} height={160} className="h-full w-full object-cover" />
                </Link>
              ))}
            </div>
          </Card>
        ) : null}

        {recent.posts.length > 0 ? (
          <Card icon="post" title="Recent posts" padded={false} action={<Link href="/posts" className="-my-2 inline-flex min-h-11 items-center no-underline">All posts ›</Link>}>
            <ListGroup bare>
              {recent.posts.map((post) => (
                <ListRow key={post.id} href={`/posts/${post.id}`} title={post.title} subtitle={postByline(post)} />
              ))}
            </ListGroup>
          </Card>
        ) : null}

        <HomeMapTile />
      </div>
    </PageWrapper>
  );
}
