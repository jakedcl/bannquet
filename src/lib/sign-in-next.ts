const BLOCKED = ['/sign-in', '/sign-up', '/forgot-password', '/reset-password', '/auth', '/invite'];

function hasAsciiControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

/** Browsers may strip C0 controls and turn `/\\t/host` into `//host`. */
function normalizesToOffSitePath(path: string): boolean {
  const stripped = path.replace(/[\x00-\x1f\x7f]/g, '');
  if (stripped.startsWith('//')) return true;
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(stripped)) return true;
  return false;
}

/** Only same-site paths. Reject protocol-relative and off-site targets. */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value) return null;
  const path = value.trim();
  if (!path.startsWith('/') || path.startsWith('//')) return null;
  if (path.includes('\\') || path.includes('://') || hasAsciiControlChar(path)) return null;
  if (normalizesToOffSitePath(path)) return null;
  const pathname = path.split('?')[0] ?? '';
  if (BLOCKED.some((item) => pathname === item || pathname.startsWith(`${item}/`))) return null;
  return path;
}

export function signInPath(next?: string | null): string {
  const safe = safeNextPath(next);
  if (!safe) return '/sign-in';
  return `/sign-in?next=${encodeURIComponent(safe)}`;
}
