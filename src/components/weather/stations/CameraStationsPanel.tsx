import sourceLinks from '../../../../config/mountain-weather/webcam-source-links.json';
import { Card } from '@/components/hub/Card';
import { CameraStationsTable } from '@/components/weather/WaterStationsTable';
import { cameraStationRows } from '@/lib/mountain-weather/water-stations';
import { standaloneCameraDefs } from '@/lib/mountain-weather/stations-panel-data';
import { webcamPagePath } from '@/lib/mountain-weather/webcams';

export async function CameraStationsPanel({ intro = true }: { intro?: boolean }) {
  const rows = cameraStationRows(await standaloneCameraDefs(), webcamPagePath);
  return (
    <>
      <Card title={`Cameras (${rows.length})`}>
        {intro ? (
          <p className="text-xs text-ink-2">
            Cameras with no weather station of their own. Each is named for what it shows and who runs it. A camera mounted
            at a weather station is on that station&rsquo;s row in Weather. Cameras without verified positions stay in the list but do not have a map pin.
          </p>
        ) : null}
        <CameraStationsTable rows={rows} />
      </Card>
      <Card title="More webcam sources">
        <p className="mb-3 text-xs text-ink-2">Additional public camera pages and directories. Open the original source for available views.</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from(new Set(sourceLinks.sources.map((source) => source.state))).sort().map((state) => (
            <div key={state}>
              <h3 className="mb-1 text-sm font-bold">{state === 'ALL' ? 'Regional networks' : state}</h3>
              <ul className="space-y-1 text-sm">
                {sourceLinks.sources.filter((source) => source.state === state).sort((a, b) => a.name.localeCompare(b.name)).map((source) => (
                  <li key={source.url}><a className="underline" href={source.url} target="_blank" rel="noopener noreferrer">{source.name}</a></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}