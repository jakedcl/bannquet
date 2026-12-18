import { Notice } from '@/components/hub/Notice';

/** Shown instead of a broken iframe or still when we know the embed is down. */
export function WebcamUnavailableNotice({ operatorUrl, operator }: { operatorUrl: string; operator: string }) {
  return (
    <Notice title="Camera unavailable right now" tone="warn">
      <p>
        The live embed is not playable at the moment. The camera may come back on its own — this page will show the live
        view again when it does.
      </p>
      <p className="mt-2">
        <a href={operatorUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">
          Open {operator}&apos;s camera page ›
        </a>
      </p>
    </Notice>
  );
}