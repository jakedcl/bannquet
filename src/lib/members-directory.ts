import { sql } from 'drizzle-orm';
import { getDb } from '@/db';

export type DirectoryMember = {
  id: string;
  handle: string | null;
  name: string;
  avatarUrl: string | null;
  region: string | null;
};

type QueryRows = { rows?: Record<string, unknown>[] };

function asRows(result: unknown): Record<string, unknown>[] {
  if (Array.isArray(result)) return result as Record<string, unknown>[];
  return (result as QueryRows).rows ?? [];
}

function text(value: unknown): string | null {
  if (value == null) return null;
  const next = String(value);
  return next.length > 0 ? next : null;
}

export async function listApprovedMembers(): Promise<DirectoryMember[]> {
  const result = await getDb().execute(sql`
    select u.id, u.handle, u.display_name, u.avatar_url, u.home_region
    from users u
    where u.role in ('member', 'admin')
  `);
  return asRows(result).flatMap((row) => {
    const id = text(row.id);
    if (!id) return [];
    const handle = text(row.handle);
    const displayName = text(row.display_name);
    return [{
      id,
      handle,
      name: displayName || handle || 'Friend',
      avatarUrl: text(row.avatar_url),
      region: text(row.home_region),
    }];
  });
}
