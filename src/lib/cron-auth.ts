/** Vercel Cron and manual refreshes send `Authorization: Bearer <CRON_SECRET>`. */
export function authorizeCronRequest(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get('authorization');
  return header === `Bearer ${secret}`;
}