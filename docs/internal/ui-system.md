# UI system: where to change what

Built in the 2026 UI revamp (plan: `ui-revamp-plan.md`, weather sources: `weather-inventory.md`). One rule: **pages use components, components use tokens, tokens live in one file.**

## Change it once, it changes everywhere

| I want to change... | Edit |
|---|---|
| A color (page, text, green, yellow, brown, danger, avalanche, chart) | `src/app/styles/tokens.css` `@theme` |
| Corner radius, border width, shadows, photo tint | `tokens.css` (`--radius-*`, `--border-*`, `--shadow-*`, `--gradient-*`) |
| Text sizes, letter spacing (13px floor, 12px only for caps tags) | `tokens.css` (`--text-*`, `--tracking-*`) |
| Animation speeds | `tokens.css` (`--duration-*`, `--ease-soft`); motion rules in `motion.css` |
| How buttons, chips, tags, panels, fields, switches, hero look | `src/app/styles/components.css` |
| Top bar and the menu | `src/components/hub/TopBar.tsx` with `HeaderSectionNav` (the five Conditions tabs) and `HeaderPlaceSearch` (place search), both desktop only. The map icon and the profile picture (opens Community) show at every width. Menu contents: `MENU_SECTIONS`, `menuAccordionLinks()`, and `headerDropdownLinks()` in `src/lib/sections.ts` (three sections: Conditions, Map, Community). Grouped sections: closed accordion by default; the row toggles `aria-expanded` chips (section home first via `*_MENU_LINKS`, then sub-pages). Plain rows stay direct links. There is no brown section sub-nav bar under the header. |
| Back button | `HeaderBackButton.tsx` in the warm tan header (left of the logo); parent via `pageTrail` (`sections.ts`). `BackBar.tsx` is unused. |
| Weather pieces (tiles, hourly strip, danger scale, freshness line) | `src/components/mountain-weather/kit.tsx` |

## Components (src/components/hub)

**Icons:** one set in `src/components/icons/` (24 px grid, 1.75 px round stroke, `currentColor`). `Icon` draws a glyph, `IconBadge` puts it on a flat tile (green, brown with yellow, yellow, cream), `IconLabel` puts one before a short table label, and `Card` and `DashPanel` take an `icon`. Which page gets which icon: `src/lib/icons/page-icons.ts` (`ListRow`, the menu and the header dropdowns read it, and a test fails if a menu page has none). Draw new glyphs in `glyphs.tsx` in the same style; no icon fonts or icon packages. `Switcher` items take an `icon` (hidden on phones past four items). Weather condition icons (`ConditionIcon`, rule in `src/lib/icons/weather-condition.ts`) only picture the NWS's own forecast words (storm beats mix beats snow beats rain, and so on); text with no match gets no icon, never a guess.

`Button`/`buttonClass(kind, size)` (kinds: yellow, green, brown, gray, danger, plain, admin; sizes: sm, md, lg, full, icon), `chipClass`, `Tag`, `Card` (green title bar, `tone="cream"`; add `className="directory-panel"` for browse tables), `DirectoryAsyncFallback` / `DirectoryEmpty` (loading and empty states on browse pages), `Notice` (empty, error, warn), `PageHero` (`photo` for Home and weather), `HubPage` (uses `directory-stack` spacing from `directory.css`), `ListRow`, `Switcher`, `Avatar`, `Sheet`.

## Rules

- No raw hex, `retro-*`, arbitrary color classes or raw Tailwind grays in `.tsx`. `npm run check:ui` fails on them. Files that must draw with literal colors (canvas, MapLibre paint, the theme-color meta tag) are listed in `ALLOW` in `scripts/check-ui-tokens.mjs`.
- Use token radii and flat borders. Reserve shadows for floating panels and menus.
- Missing data says so with a `Notice`. Never leave a gap.
- Tap targets 40px (small buttons 32px). Text that cannot break gets `[overflow-wrap:anywhere]`.

## Checking a change

`npm run build && npm run start`, then `npm run shots <label>` writes phone and desktop screenshots to `.ui-shots/<label>/` to compare. In cloud agents start the server with `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt` or weather sources show as errors.

## Labels

Labels say what a person sees, not where the data came from. Source names go in the credit line (popup source line, `/sources`, "Sources for this page", the on-map source note behind the (i) button).

- Plain words, about a grade-8 reading level. "Snow on the ground", not "NOHRSC snow analysis". "Chance of snow", not "WPC snowfall probability". "Satellite, true colour", not "GOES-19 geocolor". "Radar", not "Radar mosaic (RIDGE)".
- No agency acronyms in labels (NOHRSC, WPC, SPC, NDFD, QPF, WSSI, AVG, GLM) unless it is the word people use. NWS and USGS may sit in a credit or a subtitle after a dot, not in a heading or legend row.
- The honesty words stay exact and capitalised where they tag a value: Measured, Forecast, Predicted, Calculated, Estimated. Do not swap them for friendlier words.
- When a label drops a source name, check the same source is still named nearby (popup, footnote, `officialProductName` on a map product, or `/sources`). Never drop a credit.
- Weather map legend section titles: "Points you tap", "Shaded area", "Background picture".
- Wording only: ids, localStorage keys, URLs and CSS classes keep their names.
