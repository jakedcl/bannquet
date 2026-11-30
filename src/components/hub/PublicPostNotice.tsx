import { Notice } from '@/components/hub/Notice';

/** One-line reminder on create / upload flows. */
export function PublicPostNotice() {
  return <Notice className="!py-2.5">Everything you post on Bannquet is public.</Notice>;
}