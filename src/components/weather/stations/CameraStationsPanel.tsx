import sourceLinks from '../../../../config/mountain-weather/webcam-source-links.json';
import { Card } from '@/components/hub/Card';
import { CameraStationsBrowse } from '@/components/weather/stations/CameraStationsBrowse';
import { WebcamCardsGrid } from '@/components/weather/stations/WebcamCardsGrid';
import type { StationsDisplayMode } from '@/lib/mountain-weather/stations-display';
import { loadWebcamAvailabilityMap } from '@/lib/mountain-weather/webcam-availability.server';
import { partitionCamerasForList } from '@/lib/mountain-weather/webcam-availability';
import { loadWebcamPreviewUrlMap } from '@/lib/mountain-weather/webcam-preview';
import { cameraStationRows } from '@/lib/mountain-weather/water-stations';
import { standaloneCameraDefs } from '@/lib/mountain-weather/stations-panel-data';
import { webcamPagePath } from '@/lib/mountain-weather/webcams';

export async function CameraStationsPanel({
  intro = true,
  display = 'list',
}: {
  intro?: boolean;
  display?: StationsDisplayMode;
}) {
  const defs = await standaloneCameraDefs();
  const baseRows = cameraStationRows(defs, webcamPagePath);
  const availabilityMap = await loadWebcamAvailabilityMap();
  const previewMap = await loadWebcamPreviewUrlMap(defs, availabilityMap);
  const withStatus = baseRows.map((row) => ({
    ...row,
    previewUrl: previewMap.get(row.id) ?? null,
    availability: availabilityMap.get(row.id)?.state ?? 'unknown',
  }));
  const { primary, unavailable } = partitionCamerasForList(withStatus, availabilityMap);

  if (display === 'cards') {
    const cardRows = withStatus.map((row) => ({
      id: row.id,
      name: row.name,
      href: row.href,
      state: row.state,
      operator: row.operator,
      presentation: row.presentation,
      previewUrl: row.previewUrl,
      availability: row.availability,
    }));
    const partitioned = partitionCamerasForList(cardRows, availabilityMap);
    return (
      <Card title={`Cameras (${baseRows.length})`}>
        {intro ? (
          <p className="mb-3 text-xs text-ink-2">
            Every standalone camera at a glance. Open one for the full live view and operator link.
          </p>
        ) : null}
        <WebcamCardsGrid primary={partitioned.primary} unavailable={partitioned.unavailable} />
      </Card>
    );
  }

  return (
    <>
      <Card title={`Cameras (${baseRows.length})`}>
        {intro ? (
          <p className="text-xs text-ink-2">
            Cameras with no weather station of their own. Each is named for what it shows and who runs it. A camera mounted
            at a weather station is on that station&rsquo;s row in Weather. Cameras without verified positions stay in the
            list but do not have a map pin.
            {primary.some((row) => row.availability === 'unknown') ? (
              <>
                {' '}
                <span className="font-bold">Status unknown</span> means we could not verify the embed this refresh (often a
                temporary network issue), not that the camera is down.
              </>
            ) : null}
          </p>
        ) : null}
        <CameraStationsBrowse primary={primary} unavailable={unavailable} />
      </Card>
      <Card title="More webcam sources">
        <p className="mb-3 text-xs text-ink-2">
          Additional public camera pages and directories. Open the original source for available views.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from(new Set(sourceLinks.sources.map((source) => source.state)))
            .sort()
            .map((state) => (
              <div key={state}>
                <h3 className="mb-1 text-sm font-bold">{state === 'ALL' ? 'Regional networks' : state}</h3>
                <ul className="space-y-1 text-sm">
                  {sourceLinks.sources
                    .filter((source) => source.state === state)
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((source) => (
                      <li key={source.url}>
                        <a className="underline" href={source.url} target="_blank" rel="noopener noreferrer">
                          {source.name}
                        </a>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
        </div>
      </Card>
    </>
  );
}