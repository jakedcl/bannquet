import { redirect } from 'next/navigation';
import PageWrapper from '@/components/ui/PageWrapper';
import { AdminMemberTable, InviteTable } from '@/components/admin/AdminTables';
import { InviteForm } from '@/components/auth/InviteForm';
import { PendingQueue } from '@/components/auth/PendingDecision';
import { Card } from '@/components/hub/Card';
import { getViewer } from '@/app/sign-in/actions';
import { Notice } from '@/components/hub/Notice';
import { listInvites, listMembers } from '@/lib/auth/members';
import { inviteState } from '@/lib/membership';
import { signInPath } from '@/lib/sign-in-next';
import { HubPage } from '@/components/hub/Page';
import { loadAskSpendSummary, type AskSpendSummary } from '@/lib/ask/spend';

export const metadata = { title: 'Admin' };

export const dynamic = 'force-dynamic';

function formatLastSignIn(value: Date | null): string {
  if (!value) return '—';
  return value.toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/New_York',
  });
}

function formatUsd(value: number): string {
  return `$${value.toFixed(4)}`;
}

function AskSpendCard({ summary }: { summary: AskSpendSummary | null }) {
  if (!summary) {
    return (
      <Card title="Ask Bannquet spend">
        <Notice tone="error" title="Spend unavailable">
          Ask usage could not be read from the database.
        </Notice>
      </Card>
    );
  }

  return (
    <Card title="Ask Bannquet spend">
      <dl className="grid gap-2 text-sm">
        <div>
          <dt className="font-heading text-meta uppercase">Today (UTC)</dt>
          <dd>
            {summary.today.requests} requests · {formatUsd(summary.today.spendUsd)} estimated
          </dd>
        </div>
        <div>
          <dt className="font-heading text-meta uppercase">Last 7 days</dt>
          <dd>
            {summary.last7Days.requests} requests · {formatUsd(summary.last7Days.spendUsd)} estimated
          </dd>
        </div>
        <div>
          <dt className="font-heading text-meta uppercase">This month (UTC)</dt>
          <dd>
            {summary.thisMonth.requests} requests · {formatUsd(summary.thisMonth.spendUsd)} estimated
          </dd>
        </div>
        <div>
          <dt className="font-heading text-meta uppercase">Daily cap</dt>
          <dd>
            {summary.requestCap} requests or {formatUsd(summary.spendCapUsd)} estimated, shared across every
            server
          </dd>
        </div>
      </dl>
      {summary.days.length > 0 ? (
        <ul className="mt-3 divide-y divide-hairline text-sm">
          {summary.days.map((row) => (
            <li key={row.day} className="flex justify-between gap-3 py-1">
              <span>{row.day}</span>
              <span>
                {row.requests} · {formatUsd(row.spendUsd)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm">No Ask answers recorded in the last 7 days.</p>
      )}
    </Card>
  );
}

export default async function AdminPage() {
  const viewer = await getViewer();
  if (!viewer) redirect(signInPath('/admin'));
  if (viewer.role !== 'admin') redirect('/');

  const [members, invites, askSpend] = await Promise.all([
    listMembers(),
    listInvites(),
    loadAskSpendSummary().catch(() => null),
  ]);
  const pending = members.filter((member) => member.role === 'pending');
  const approved = members.filter((member) => member.role !== 'pending');

  return (
    <PageWrapper>
      <HubPage title="Admin" width="5xl">
        <AskSpendCard summary={askSpend} />

        <Card title="Invites">
          <InviteForm />
        </Card>

        <Card title="Invite list">
          {invites.length === 0 ? (
            <p className="text-sm">No invites yet.</p>
          ) : (
            <InviteTable
              rows={invites.map((invite) => ({
                code: invite.code,
                email: invite.email ?? '—',
                status: inviteState({
                  email: invite.email,
                  expiresAt: invite.expiresAt,
                  usedAt: invite.usedAt,
                }),
              }))}
            />
          )}
        </Card>

        <PendingQueue
          members={pending.map((member) => ({
            id: member.id,
            displayName: member.displayName,
            email: member.email,
            handle: member.handle,
          }))}
        />

        <Card title="Members">
          {approved.length === 0 ? (
            <p className="text-sm">Nobody has signed in yet.</p>
          ) : (
            <AdminMemberTable
              rows={approved.map((member) => ({
                id: member.id,
                name: member.displayName || member.handle || 'Friend',
                href: member.handle ? `/user/${member.handle}` : null,
                email: member.email ?? '—',
                role: member.role,
                lastSignIn: formatLastSignIn(member.lastSignInAt),
                canReset: Boolean(member.email),
              }))}
            />
          )}
        </Card>
      </HubPage>
    </PageWrapper>
  );
}
