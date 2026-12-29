import type { Metadata } from 'next';
import { AskChat } from '@/components/ask/AskChat';
import { PageHero } from '@/components/hub/PageHero';
import PageWrapper from '@/components/ui/PageWrapper';
import { askEnabled } from '@/lib/ask/rate-limit';

export const metadata: Metadata = {
  title: 'Ask Bannquet',
  description: 'Ask about Northeast mountains, weather, snow, rivers, fishing, and webcams using Bannquet data.',
};

export const dynamic = 'force-dynamic';

export default function AskPage() {
  return (
    <PageWrapper>
      <PageHero
        eyebrow="Bannquet"
        title="Ask Bannquet"
        subtitle="Mountains, weather, snow, rivers, fishing, and webcams"
      />
      <div className="mx-auto max-w-3xl px-4 pb-12 pt-4">
        <AskChat enabled={askEnabled()} />
      </div>
    </PageWrapper>
  );
}
