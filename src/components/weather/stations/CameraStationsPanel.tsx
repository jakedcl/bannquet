import { Card } from '@/components/hub/Card';
import { CameraStationsBrowse } from '@/components/weather/stations/CameraStationsBrowse';
import { WebcamCardsGrid } from '@/components/weather/stations/WebcamCardsGrid';
import type { StationsDisplayMode } from '@/lib/mountain-weather/stations-display';
import { loadWebcamAvailabilityMap, partitionCamerasForList } from '@/lib/mountain-weather/webcam-availability';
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
  const defs = standaloneCameraDefs();
  const defsById = new Map(defs.map((cam) => [cam.id, cam]));
  const baseRows = cameraStationRows(defs, webcamPagePath);
  const availabilityMap = await loadWebcamAvailabilityMap();
  const withStatus = baseRows.map((row) => ({
    ...row,
    availability: availabilityMap.get(row.id)?.state ?? 'unknown',
  }));
  const { primary, unavailable } = partitionCamerasForList(withStatus, availabilityMap);

  if (display === 'cards') {
    const previewMap = await loadWebcamPreviewUrlMap(defs, availabilityMap);
    const cardRows = withStatus.map((row) => ({
      id: row.id,
      name: row.name,
      href: row.href,
      state: row.state,
      operator: row.operator,
      previewUrl: previewMap.get(row.id) ?? null,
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
    <Card title={`Cameras (${baseRows.length})`}>
      {intro ? (
        <p className="text-xs text-ink-2">
          Cameras with no weather station of their own. Each is named for what it shows and who runs it. A camera mounted
          at a weather station (the four New York Mesonet site cameras) is on that station&rsquo;s row in Weather.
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
  );
}