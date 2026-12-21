import { freshnessOf } from '@/components/mountain-weather/kit';
import { afdKeyMessagesBody, afdKeyMessagesDisplayLines } from '@/lib/mountain-weather/afd-key-messages';
import type { OfficeBulletinBundle } from '@/lib/mountain-weather/read-office-bulletins';
import { afdSourceDef, mountainWfoOrgLabel } from '@/lib/mountain-weather/nws-office';
import type { MountainWfo } from '@/lib/mountain-weather/nws-office';

/** Always-visible AFD Key Messages heads-up above the forecast matrix. */
export function ForecastKeyMessagesStrip({
  bulletins,
}: {
  bulletins: OfficeBulletinBundle | null | undefined;
}) {
  if (!bulletins) return null;
  const afd = bulletins.afd;
  if (afd.status === 'error' || !afd.data) return null;
  const raw = afdKeyMessagesBody(afd.data);
  if (!raw) return null;

  const office = bulletins.office as MountainWfo;
  const org = mountainWfoOrgLabel(office);
  const def = afdSourceDef(office);
  const href = afd.sourceUrl ?? def.url;
  const lines = afdKeyMessagesDisplayLines(raw);
  if (lines.length === 0) return null;

  const { ago } = freshnessOf(afd.issuedAt);
  const issued = ago ? `issued ${ago}` : afd.issuedAt ? 'issued recently' : null;

  return (
    <div className="border-b border-hairline bg-surface-cream px-2.5 py-1.5 sm:px-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
        <p className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">Key messages</p>
        <p className="text-caption leading-tight text-ink-3">
          <span>{org}</span>
          {issued ? <span> · {issued}</span> : null}
          <span>
            {' · '}
            <a href={href} className="font-bold underline text-ink-2" target="_blank" rel="noopener noreferrer">
              Original ›
            </a>
          </span>
        </p>
      </div>
      <ul className="mt-1 list-none space-y-0.5 text-caption leading-tight text-ink">
        {lines.map((line, i) => (
          <li key={i} className="[overflow-wrap:anywhere]">
            {/^\d+\.\s/.test(line) ? (
              <span>
                <span className="font-bold tabular-nums text-ink-2">{line.match(/^\d+\./)?.[0]} </span>
                {line.replace(/^\d+\.\s*/, '')}
              </span>
            ) : (
              line
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}