import Link from 'next/link';
import { Card } from '@/components/hub/Card';
import { Tag } from '@/components/hub/Button';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import { findMountainPlaceCatalogEntry } from '@/lib/mountain-weather/places';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import { readAscrWhitefaceTimelapse } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import { ASRC_WHITEFACE_TIMELAPSE_DEF } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import { stationPagePath } from '@/lib/mountain-weather/station-links';
import { findStation } from '@/lib/mountain-weather/station-directory';
import type { WebcamDef } from '@/lib/mountain-weather/webcams';
import { webcamKindLabel } from '@/lib/mountain-weather/webcam-display';
import { webcamTermsLabel } from '@/lib/mountain-weather/webcams';

export async function WebcamView({ webcam }: { webcam: WebcamDef }) {
  const media =
    webcam.sourceId === 'uasrc-whiteface-timelapse' && webcam.presentation === 'embed-mp4'
      ? await readAscrWhitefaceTimelapse()
      : null;

  return (
    <div className="space-y-5">
      <Card title="This webcam">
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <Tag kind="outline">{webcamKindLabel(webcam.kind)}</Tag>
          <span>{webcam.state}</span>
          {webcam.elevationFt !== null ? <span>· {webcam.elevationFt.toLocaleString('en-US')} ft</span> : null}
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
        <p className="mt-2 text-sm text-ink-2">
          License on Bannquet: <span className="text-ink">{webcamTermsLabel(webcam.terms)}</span>
          {webcam.termsNote ? ` — ${webcam.termsNote}` : ''}
        </p>
        <p className="mt-3 text-sm">{webcam.about}</p>
      </Card>

      {webcam.presentation === 'embed-mp4' && media ? (
        <Card title="Live view">
          {media.status === 'error' || !media.data ? (
            <SourceErrorNote label={webcam.name} href={media.sourceUrl ?? ASRC_WHITEFACE_TIMELAPSE_DEF.url} />
          ) : (
            <>
              <video className="max-h-96 w-full well bg-black" controls playsInline preload="metadata" src={media.data.mp4Url}>
                Timelapse MP4
              </video>
              <SourceReceipt
                org={ASRC_WHITEFACE_TIMELAPSE_DEF.org}
                product={webcam.name}
                at={media.issuedAt}
                verb="updated"
                status={media.status}
                expectedEveryHours={ASRC_WHITEFACE_TIMELAPSE_DEF.expectedEveryHours}
                href={media.sourceUrl}
              />
            </>
          )}
        </Card>
      ) : (
        <Card title="View">
          <p className="text-sm">
            Bannquet links to this camera on the operator&apos;s site; it does not embed the image here.
          </p>
          <p className="mt-3 text-sm">
            <a href={webcam.viewUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">
              Open {webcam.name} ›
            </a>
          </p>
        </Card>
      )}

      {webcam.placeIds.length > 0 ? (
        <Card title="On these place pages (Live tab)">
          <ul className="divide-y divide-hairline text-sm">
            {webcam.placeIds.map((placeId) => {
              const place = findMountainPlaceCatalogEntry(placeId);
              if (!place) return null;
              return (
                <li key={placeId} className="py-2 first:pt-0 last:pb-0">
                  <Link
                    href={`${mountainWeatherPath(place.state, place.sectionId, place.id)}?tab=live`}
                    className="font-bold underline"
                  >
                    {place.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : null}

      {webcam.stationIds.length > 0 ? (
        <Card title="Linked weather stations">
          <ul className="divide-y divide-hairline text-sm">
            {webcam.stationIds.map((stationId) => {
              const station = findStation(stationId);
              return (
                <li key={stationId} className="py-2 first:pt-0 last:pb-0">
                  <a href={stationPagePath(stationId)} className="font-bold underline">
                    {station?.name ?? stationId}
                  </a>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}