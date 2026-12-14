import { GLYPHS } from './glyphs';

export type GlyphName = keyof typeof GLYPHS;

/** Names that reuse another glyph. */
const ALIASES = {
  hazard: 'alert',
  other: 'pin',
  community: 'campfire',
  mountains: 'mountain',
  fishing: 'fish',
  peak_finder: 'compass',
  account: 'settings',
} as const satisfies Record<string, GlyphName>;

export type IconName = GlyphName | keyof typeof ALIASES;

export const ICON_NAMES = [...Object.keys(GLYPHS), ...Object.keys(ALIASES)] as IconName[];

export function glyphFor(name: IconName): GlyphName {
  return name in ALIASES ? ALIASES[name as keyof typeof ALIASES] : (name as GlyphName);
}

/** One glyph from the set, in the current text color. Decorative unless given a `label`. */
export function Icon({
  name,
  className = 'h-5 w-5',
  label,
  strokeWidth = 1.75,
}: {
  name: IconName;
  className?: string;
  label?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {GLYPHS[glyphFor(name)]}
    </svg>
  );
}

export type BadgeTone = 'green' | 'brown' | 'yellow' | 'cream';

/** A glyph on a small beveled tile, for menu rows, list rows and headings. */
export function IconBadge({
  name,
  tone = 'green',
  size = 'md',
  className = '',
}: {
  name: IconName;
  tone?: BadgeTone;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeClass = size === 'sm' ? '[--badge:1.75rem]' : size === 'lg' ? '[--badge:3.25rem]' : '';
  const toneClass = tone === 'green' ? '' : `icon-badge-${tone}`;
  return (
    <span className={`icon-badge ${toneClass} ${sizeClass} ${className}`} aria-hidden="true">
      <Icon name={name} className="" strokeWidth={size === 'sm' ? 2 : 1.75} />
    </span>
  );
}
