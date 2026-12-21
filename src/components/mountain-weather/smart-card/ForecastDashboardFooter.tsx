import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { SourceReceipt } from '@/components/mountain-weather/kit';
import { discussionHeading, reflowProductText } from '@/lib/mountain-weather/format-display';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { BalloonForecastSection } from '@/components/mountain-weather/BalloonForecastSection';
import type { OfficeBulletinBundle } from '@/lib/mountain-weather/read-office-bulletins';
import type { readBalloonForPlace } from '@/lib/mountain-weather/read-place-balloon';
import { afdSourceDef, ghwoUrl, mountainWfoOrgLabel } from '@/lib/mountain-weather/nws-office';
import { NWS_HWO_BTV_DEF } from '@/lib/mountain-weather/registry';
import type { MountainWfo } from '@/lib/mountain-weather/nws-office';

type Balloon = Awaited<ReturnType<typeof readBalloonForPlace>>;

function AfdBody({ bundle }: { bundle: OfficeBulletinBundle }) {
  const office = bundle.office as MountainWfo;
  const org = mountainWfoOrgLabel(office);
  const def = afdSourceDef(office);
  const afd = bundle.afd;

  if (afd.status === 'error' || !afd.data) {
    return (
      <>
        <SourceErrorNote label="Forecast discussion" href={afd.sourceUrl ?? def.url} />
        <SourceReceipt org={org} product="Area Forecast Discussion (AFD)" status="error" href={def.url} />
      </>
    );
  }

  return (
    <div className="space-y-4 text-sm">
      {afd.data.sections.map((section) => (
        <div key={section.key}>
          <h4 className="font-heading text-meta font-bold uppercase">{discussionHeading(section.title)}</h4>
          <div className="mt-1 space-y-2 text-meta text-ink">
            {section.body.trim()
              ? reflowProductText(section.body).map((para, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {para}
                  </p>
                ))
              : (
                  <p className="text-ink-2">Nothing in this section today.</p>
                )}
          </div>
        </div>
      ))}
      <SourceReceipt
        org={org}
        product="Area Forecast Discussion (AFD)"
        at={afd.issuedAt}
        status={afd.status}
        expectedEveryHours={def.expectedEveryHours}
        href={afd.sourceUrl}
      />
    </div>
  );
}

function HwoBody({ bundle }: { bundle: OfficeBulletinBundle }) {
  const office = bundle.office as MountainWfo;
  const org = mountainWfoOrgLabel(office);
  if (office !== 'BTV' || bundle.hwo === null) {
    return (
      <p className="text-sm">
        This office publishes its hazard outlook as maps on the NWS site.{' '}
        <a href={ghwoUrl(office)} className="font-bold underline" target="_blank" rel="noopener noreferrer">
          Open GHWO ›
        </a>
      </p>
    );
  }
  const hwo = bundle.hwo;
  if (hwo.status === 'error' || !hwo.data) {
    return <SourceErrorNote label="Hazardous Weather Outlook" href={hwo.sourceUrl ?? NWS_HWO_BTV_DEF.url} />;
  }
  return (
    <div className="space-y-3 text-sm">
      {hwo.data.sections.map((section) => (
        <div key={section.key}>
          <h4 className="font-heading text-meta font-bold uppercase">{discussionHeading(section.title)}</h4>
          <div className="mt-1 space-y-2 text-meta text-ink">
            {reflowProductText(section.body).map((para, i) => (
              <p key={i} className="whitespace-pre-line">
                {para}
              </p>
            ))}
          </div>
        </div>
      ))}
      <SourceReceipt
        org={org}
        product="Hazardous Weather Outlook (HWO)"
        at={hwo.issuedAt}
        status={hwo.status}
        expectedEveryHours={NWS_HWO_BTV_DEF.expectedEveryHours}
        href={hwo.sourceUrl}
      />
    </div>
  );
}

/** Single-level collapsibles for AFD and winds aloft (no nested forecast panels). */
export function ForecastDashboardFooter({
  bulletins,
  balloon,
}: {
  bulletins: OfficeBulletinBundle | null | undefined;
  balloon: Balloon | null | undefined;
}) {
  if (!bulletins && !balloon) return null;

  return (
    <div className="divide-y divide-hairline border-t border-hairline">
      {bulletins ? (
        <CollapsibleSection title="Forecaster discussion" subtitle="AFD from the local NWS office" defaultOpen={false}>
          <AfdBody bundle={bulletins} />
          <div className="mt-4 border-t border-hairline pt-4">
            <h4 className="font-heading text-meta font-bold uppercase">Hazards in the coming week</h4>
            <div className="mt-2">
              <HwoBody bundle={bulletins} />
            </div>
          </div>
        </CollapsibleSection>
      ) : null}
      {balloon ? (
        <BalloonForecastSection result={balloon} />
      ) : null}
    </div>
  );
}