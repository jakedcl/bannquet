import { redirect } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { Card } from '@/components/hub/Card';
import { UploadWorkspace } from '@/components/upload/UploadWorkspace';
import { getViewer } from '@/app/sign-in/actions';
import { listAttachCatalog } from '@/lib/post-attach-catalog';
import { isDatabaseConfigured } from '@/db';
import { APPROVAL_WAIT, canContribute } from '@/lib/membership';
import { presetFromCatalog } from '@/lib/trip-draft';
import { signInPath } from '@/lib/sign-in-next';
import { cardTypeFromKind } from '@/lib/upload/upload-items';
import { HubPage } from '@/components/hub/Page';

export const metadata = { title: 'Upload' };

export const dynamic = 'force-dynamic';

/**
 * One upload page: drop photos, GPX or FIT files and each becomes a card with
 * its fields filled in from the file. `?kind=photo|route|pin|post` (links
 * across the site) opens with an empty card of that kind.
 */
export default async function UploadPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; pin?: string | string[]; route?: string | string[]; photo?: string | string[] }>;
}) {
  const params = await searchParams;
  const start = cardTypeFromKind(params.kind);
  const viewer = await getViewer();
  if (!viewer) redirect(signInPath(params.kind ? `/upload?kind=${encodeURIComponent(params.kind)}` : '/upload'));

  if (!canContribute(viewer.role)) {
    return (
      <PageWrapper>
        <HubPage title="Upload" width="2xl">
          <Card>
            <p className="text-sm font-bold">{APPROVAL_WAIT}</p>
          </Card>
        </HubPage>
      </PageWrapper>
    );
  }

  const catalog = start === 'post' && isDatabaseConfigured()
    ? await listAttachCatalog().catch(() => [])
    : null;
  const preset = presetFromCatalog(catalog ?? [], {
    pin: params.pin,
    route: params.route,
    photo: params.photo,
  });

  return (
    <PageWrapper>
      <HubPage title="Upload" width="2xl">
        <UploadWorkspace
          key={params.kind ?? ''}
          viewerId={viewer.id}
          start={start}
          preset={start === 'post' ? preset : []}
          catalog={catalog}
        />
      </HubPage>
    </PageWrapper>
  );
}
