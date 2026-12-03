/**
 * How long the chat waits before asking for new messages again. Every ask is a
 * database query that keeps the database awake, so a quiet room slows down:
 * 5 s while it is busy, 15 s after a minute of quiet, 30 s after five.
 */
export function chatPollDelayMs(quietMs: number): number {
  if (quietMs < 60_000) return 5_000;
  if (quietMs < 5 * 60_000) return 15_000;
  return 30_000;
}
