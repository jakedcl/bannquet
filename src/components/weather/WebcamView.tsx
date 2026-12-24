import Link from 'next/link';
import { Card } from '@/components/hub/Card';
import { Tag } from '@/components/hub/Button';
import { WebcamEmbedContent } from '@/components/weather/WebcamEmbedContent';
import { findMountainPlaceCatalogEntry } from '@/lib/mountain-weather/places';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import { loadWebcamEmbedMedia, webcamNeedsIngestMedia } from '@/lib/mountain-weather/webcam-embed-load';
import { stationPagePath } from '@/lib/mountain-weather/station-links';
import { findStation } from '@/lib/mountain-weather/station-directory';
import type { WebcamDef } from '@/lib/mountain-weather/webcams';
import { MapSpotLink } from '@/components/map/MapSpotLink';
import { webcamPosition } from '@/lib/mountain-weather/place-webcams';
import { webcamKindLabel } from '@/lib/mountain-weather/webcam-display';
import { loadWebcamAvailability } from '@/lib/mountain-weather/webcam-availability.server';

async function loadMedia(webcam: WebcamDef) {
  if (!webcamNeedsIngestMedia(webcam)) return null;
  return loadWebcamEmbedMedia(webcam);
}

export async function WebcamView({ webcam }: { webcam: WebcamDef }) {
  const [media, availabilityRecord] = await Promise.all([loadMedia(webcam), loadWebcamAvailability(webcam.id)]);
  const availability = availabilityRecord?.state ?? 'unknown';
  const embedded = webcam.presentation !== 'link';
  const position = await webcamPosition(webcam);
  const placeRows = (
    await Promise.all(
      webcam.placeIds.map(async (placeId) => {
        const place = await findMountainPlaceCatalogEntry(placeId);
        return place ? { placeId, place } : null;
      }),
    )
  ).filter((row): row is { placeId: string; place: NonNullable<Awaited<ReturnType<typeof findMountainPlaceCatalogEntry>>> } => row != null);
  const stationRows = await Promise.all(
    webcam.stationIds.map(async (stationId) => ({
      stationId,
      station: await findStation(stationId),
    })),
  );

  return (
    <div className="space-y-5">
      <Card title="This webcam">
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <Tag kind="outline">{webcamKindLabel(webcam.kind)}</Tag>
          <span>{webcam.state}</span>
          {webcam.elevationFt !== null ? <span>· {webcam.elevationFt.toLocaleString('en-US')} ft</span> : null}
          <MapSpotLink map="weather" lat={position?.lat} lng={position?.lon} label={webcam.name} />
        </p>
        <p className="mt-2 text-sm">
          Operator:{' '}
          <a href={webcam.viewUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">
            {webcam.operator}
          </a>
          {webcam.hostCredit ? (
            <>
              {' '}
              · Camera at <span className="text-ink">{webcam.hostCredit}</span>
            </>
          ) : null}
        </p>
        <p className="mt-3 text-sm">{webcam.about}</p>
      </Card>

      {embedded ? (
        <Card
          title={
            webcam.presentation === 'embed-image' && !media
              ? 'Source image'
              : availability === 'down'
                ? 'Camera view'
                : 'Live view'
          }
        >
          <WebcamEmbedContent
            webcam={webcam}
            media={media}
            selected
            availability={availability}
            availabilityDetail={availabilityRecord}
          />
          <p className="mt-3 text-sm">
            <a href={webcam.viewUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">
              Full camera page on {webcam.operator}&apos;s site ›
            </a>
          </p>
        </Card>
      ) : (
        <Card title="View">
          <WebcamEmbedContent webcam={webcam} media={media} selected availabilityDetail={availabilityRecord} />
          <p className="mt-3 text-sm">
            <a href={webcam.viewUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">
              Open {webcam.name} ›
            </a>
          </p>
        </Card>
      )}

      {webcam.placeIds.length > 0 ? (
        <Card title="On these place pages (Now tab)">
          <ul className="divide-y divide-hairline text-sm">
            {placeRows.map(({ placeId, place }) => (
              <li key={placeId} className="py-2 first:pt-0 last:pb-0">
                <Link
                  href={`${mountainWeatherPath(place.state, place.sectionId, place.id)}?tab=now`}
                  className="font-bold underline"
                >
                  {place.name}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {webcam.stationIds.length > 0 ? (
        <Card title="Linked weather stations">
          <ul className="divide-y divide-hairline text-sm">
            {stationRows.map(({ stationId, station }) => (
              <li key={stationId} className="py-2 first:pt-0 last:pb-0">
                <a href={stationPagePath(stationId)} className="font-bold underline">
                  {station?.name ?? stationId}
                </a>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}