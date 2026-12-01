import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { MapRemoteImage } from '@/components/mountain-weather/MapRemoteImage';
import { ImageCaption, SourceReceipt } from '@/components/mountain-weather/kit';
import type { OfficialMapGroupId, OfficialMapsBundle, ResolvedOfficialMap } from '@/lib/mountain-weather/official-maps/types';
import { OFFICIAL_MAP_GROUP_TITLES } from '@/lib/mountain-weather/official-maps/types';

const GROUP_ORDER: OfficialMapGroupId[] = [
  'snow-winter',
  'forecast',
  'satellite-radar',
  'rivers-ice',
  'outlooks',
  'space-weather',
];

function MapCard({ map }: { map: ResolvedOfficialMap }) {
  const updated =
    map.lastModifiedEt != null
      ? `Last updated ${map.lastModifiedEt}${map.stale ? ' · graphic may be stale' : ''}`
      : 'Last updated time not in HTTP headers';
  return (
    <figure className="space-y-2 rounded-sm border border-hairline bg-white/60 p-3">
      <figcaption className="space-y-1">
        <p className="text-sm font-bold leading-snug">{map.label}</p>
        <p className="text-xs text-ink-2">
          <span className="font-bold">{map.operator}</span>
          {' · '}
          {map.kindLabel}
        </p>
        <p className="text-xs text-ink-2">{updated}</p>
      </figcaption>
      <a href={map.pageUrl} className="block min-h-12" target="_blank" rel="noopener noreferrer">
        <MapRemoteImage src={map.imageUrl} alt={map.label} expectedOk={map.httpOk} />
      </a>
      <ImageCaption label={map.lastModifiedEt} href={map.pageUrl} prefix="Last updated" />
      <p className="text-xs">
        <a href={map.pageUrl} className="font-bold underline" target="_blank" rel="noopener noreferrer">
          Official product page ›
        </a>
      </p>
    </figure>
  );
}

function GroupBlock({ title, maps }: { title: string; maps: ResolvedOfficialMap[] }) {
  if (!maps.length) return null;
  const current = maps.filter((m) => !m.veryOld);
  const old = maps.filter((m) => m.veryOld);
  return (
    <CollapsibleSection title={title} subtitle={`${maps.length} official map${maps.length === 1 ? '' : 's'}`} defaultOpen={title === 'Snow and winter'}>
      <div className="grid gap-3 sm:grid-cols-2">
        {current.map((map) => (
          <MapCard key={map.id} map={map} />
        ))}
      </div>
      {old.length ? (
        <CollapsibleSection title="Old graphics" subtitle={`${old.length} graphic${old.length === 1 ? '' : 's'} older than about 90 days`} defaultOpen={false}>
          <div className="grid gap-3 sm:grid-cols-2">
            {old.map((map) => (
              <MapCard key={map.id} map={map} />
            ))}
          </div>
        </CollapsibleSection>
      ) : null}
    </CollapsibleSection>
  );
}

export function OfficialMapsPanel({
  bundle,
  failedNote,
}: {
  bundle: OfficialMapsBundle;
  failedNote?: boolean;
}) {
  const anyMaps = GROUP_ORDER.some((g) => bundle.byGroup[g].length > 0);
  if (!anyMaps) {
    return (
      <p className="text-sm text-ink-2">
        No official map graphics resolved right now. Sources may be between issuances or temporarily unavailable.
      </p>
    );
  }
  return (
    <section className="space-y-3">
      {GROUP_ORDER.map((groupId) => (
        <GroupBlock key={groupId} title={OFFICIAL_MAP_GROUP_TITLES[groupId]} maps={bundle.byGroup[groupId]} />
      ))}
      {failedNote && bundle.failedIds.length ? (
        <p className="text-xs text-ink-2">
          {bundle.failedIds.length} configured map{bundle.failedIds.length === 1 ? '' : 's'} failed HTTP check and {bundle.failedIds.length === 1 ? 'was' : 'were'} skipped (see PR notes).
        </p>
      ) : null}
      <SourceReceipt org="Various NOAA/NWS sources" product="Official forecast and analysis graphics" href="https://www.weather.gov" linkLabel="weather.gov" />
    </section>
  );
}