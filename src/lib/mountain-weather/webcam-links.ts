/** Path to a webcam detail page (config ids only; safe for client map objects). */
export function webcamPagePath(id: string): string {
  return `/weather/webcams/${encodeURIComponent(id)}`;
}

export function webcamIdFromPagePath(href: string | null | undefined): string | null {
  if (!href) return null;
  const match = /^\/weather\/webcams\/([^/?#]+)/.exec(href);
  return match ? decodeURIComponent(match[1]!) : null;
}
