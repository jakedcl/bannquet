import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import { reflowProductText } from '@/lib/mountain-weather/format-display';
import { afdKeyMessagesBody } from '@/lib/mountain-weather/afd-key-messages';
import type { OfficeBulletinBundle } from '@/lib/mountain-weather/read-office-bulletins';
import { afdSourceDef, mountainWfoOrgLabel } from '@/lib/mountain-weather/nws-office';
import type { MountainWfo } from '@/lib/mountain-weather/nws-office';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import type { NwsTextProduct } from '@/lib/mountain-weather/bulletin-types';

function keyMessagesFromBundle(bundle: OfficeBulletinBundle): {
  body: string;
  afd: SourceResult<NwsTextProduct>;
  office: MountainWfo;
} | null {
  const afd = bundle.afd;
  if (afd.status !== 'ok' || !afd.data) return null;
  const body = afdKeyMessagesBody(afd.data);
  if (!body) return null;
  return { body, afd, office: bundle.office as MountainWfo };
}

/** Forecast tab footer: AFD Key Messages only (no full discussion or HWO). */
export function ForecastDashboardFooter({
  bulletins,
}: {
  bulletins: OfficeBulletinBundle | null | undefined;
}) {
  if (!bulletins) return null;
  const key = keyMessagesFromBundle(bulletins);
  if (!key) return null;

  const org = mountainWfoOrgLabel(key.office);
  const def = afdSourceDef(key.office);

  return (
    <div className="border-t border-hairline">
      <CollapsibleSection title="Key messages" subtitle={`${org} · Area Forecast Discussion`} defaultOpen={false}>
        <div className="space-y-3 text-sm text-ink">
          {reflowProductText(key.body).map((para, i) => (
            <p key={i} className="whitespace-pre-line text-meta">
              {para}
            </p>
          ))}
          <SourceReceipt
            org={org}
            product="Area Forecast Discussion (AFD)"
            at={key.afd.issuedAt}
            status={key.afd.status}
            expectedEveryHours={def.expectedEveryHours}
            href={key.afd.sourceUrl ?? def.url}
            linkLabel="Original"
          />
        </div>
      </CollapsibleSection>
    </div>
  );
}