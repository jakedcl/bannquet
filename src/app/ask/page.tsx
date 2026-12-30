import type { Metadata } from 'next';
import { AskChat } from '@/components/ask/AskChat';
import { PageHero } from '@/components/hub/PageHero';
import PageWrapper from '@/components/ui/PageWrapper';
import { askEnabled } from '@/lib/ask/rate-limit';
import { AskSpendPanel } from '@/components/ask/AskSpendPanel';
import { loadAskSpendSummary } from '@/lib/ask/spend';
import { getViewer } from '@/app/sign-in/actions';

export const metadata: Metadata = {
  title: 'Ask Bannquet',
  description: 'Ask about Northeast mountains, weather, snow, rivers, fishing, and webcams using Bannquet data.',
};

export const dynamic = 'force-dynamic';

export default async function AskPage() {
  const viewer = await getViewer().catch(() => null);
  const isAdmin = viewer?.role === 'admin';
  const spend = isAdmin ? await loadAskSpendSummary().catch(() => null) : null;

  return (
    <PageWrapper>
      <PageHero
        eyebrow="Bannquet"
        title="Ask Bannquet"
        subtitle="Mountains, weather, snow, rivers, fishing, and webcams"
      />
      <div className="mx-auto grid max-w-3xl gap-4 px-4 pb-12 pt-4">
        {isAdmin ? <AskSpendPanel summary={spend} showAdminLink /> : null}
        <AskChat enabled={askEnabled()} />
      </div>
    </PageWrapper>
  );
}
