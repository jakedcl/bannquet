import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { WebcamView } from '@/components/weather/WebcamView';
import { PageMapPreview } from '@/components/map/PageMapPreview';
import { weatherPreviewPins } from '@/lib/maps/page-preview.server';
import { webcamPosition } from '@/lib/mountain-weather/place-webcams';
import { findWebcam } from '@/lib/mountain-weather/webcams.server';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const webcam = await findWebcam(decodeURIComponent((await params).id));
  return { title: webcam ? webcam.name : 'Webcam' };
}

export default async function WebcamPage({ params }: Params) {
  const webcam = await findWebcam(decodeURIComponent((await params).id));
  if (!webcam) notFound();
  const position = await webcamPosition(webcam);
  return (
    <PageWrapper>
      <HubPage eyebrow="Webcam" title={webcam.name} width="4xl">
        <WebcamView webcam={webcam} />
      </HubPage>
      {position ? (
        <PageMapPreview
          mapId="weather"
          lat={position.lat}
          lng={position.lon}
          label={webcam.name}
          pins={await weatherPreviewPins(position.lat, position.lon)}
        />
      ) : null}
    </PageWrapper>
  );
}