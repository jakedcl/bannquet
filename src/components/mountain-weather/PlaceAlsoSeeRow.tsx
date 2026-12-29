export function PlaceAlsoSeeRow({ links }: { links: { href: string; label: string }[] }) {
  if (links.length === 0) return null;
  return (
    <p className="text-caption text-ink-2">
      <span className="font-bold text-ink-3">Also see </span>
      {links.map((link, i) => (
        <span key={link.href}>
          {i > 0 ? ' · ' : null}
          <a href={link.href} className="underline" target="_blank" rel="noopener noreferrer">
            {link.label}
          </a>
        </span>
      ))}
    </p>
  );
}