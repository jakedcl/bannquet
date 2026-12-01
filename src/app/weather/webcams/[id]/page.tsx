import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { WebcamView } from '@/components/weather/WebcamView';
import { findWebcam } from '@/lib/mountain-weather/webcams';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const webcam = findWebcam(decodeURIComponent((await params).id));
  return { title: webcam ? webcam.name : 'Webcam' };
}

export default async function WebcamPage({ params }: Params) {
  const webcam = findWebcam(decodeURIComponent((await params).id));
  if (!webcam) notFound();
  return (
    <PageWrapper>
      <HubPage eyebrow="Webcam" title={webcam.name} width="4xl">
        <WebcamView webcam={webcam} />
      </HubPage>
    </PageWrapper>
  );
}