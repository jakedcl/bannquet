import type { ReactNode } from 'react';

const DOT = { fill: 'currentColor', stroke: 'none' } as const;

/** New map-legend glyphs (24px grid, 1.75 stroke). */
export const MAP_LEGEND_NEW_GLYPHS = {
  air_quality: (
    <>
      <path d="M2.8 9.2h10.4a2.8 2.8 0 1 0-2.8-2.8" />
      <path d="M2.8 14h6.2" />
      <circle cx="14.2" cy="14.4" r="1" {...DOT} stroke="none" />
      <circle cx="18.2" cy="12.6" r="1" {...DOT} stroke="none" />
      <circle cx="20.4" cy="16.4" r="1" {...DOT} stroke="none" />
      <circle cx="16.6" cy="18.4" r="1" {...DOT} stroke="none" />
      <circle cx="12" cy="19" r="1" {...DOT} stroke="none" />
    </>
  ),
  airport: (
    <>
      <path d="M12 2.8c.9 0 1.5.9 1.5 2.2v4.3l7 4.2v2.2l-7-1.9v3.6l2 1.6v1.7L12 19.4l-3.5.9v-1.7l2-1.6v-3.6l-7 1.9v-2.2l7-4.2V5c0-1.3.6-2.2 1.5-2.2Z" />
    </>
  ),
  boundary: (
    <>
      <path d="M3.8 8.2 10.5 4l9.7 3.4-.9 9.2-7.6 3.8-7.8-2.8Z" strokeDasharray="2.2 2.6" />
      <circle cx="3.8" cy="8.2" r="1.3" {...DOT} stroke="none" />
      <circle cx="20.2" cy="7.4" r="1.3" {...DOT} stroke="none" />
      <circle cx="12.4" cy="20.2" r="1.3" {...DOT} stroke="none" />
    </>
  ),
  firetower: (
    <>
      <path d="M6.5 5.6h11v4.9h-11Z" />
      <path d="M4.6 5.6 12 2.8l7.4 2.8" />
      <path d="M8 10.5 5.6 21M16 10.5l2.4 10.5" />
      <path d="M7 15.6h10M6.4 21l9.4-10.5M17.6 21 8.2 10.5" />
    </>
  ),
  forecast_zones: (
    <>
      <path d="M3.5 6.4c0-1.1.9-2 2-2h13c1.1 0 2 .9 2 2v11.2c0 1.1-.9 2-2 2h-13c-1.1 0-2-.9-2-2Z" />
      <path d="M3.6 12.2l5.4-1.4 3.4 2.8 8-2" />
      <path d="M9 10.8 10.4 4.5M12.4 13.6l-.8 6" />
    </>
  ),
  hut: (
    <>
      <path d="M2.8 12 12 4.5l9.2 7.5" />
      <path d="M5 10.4v10.1h14V10.4" />
      <path d="M16.5 7.6V4.6h2.3v4.9" />
      <path d="M10 20.5v-5h4v5" />
      <path d="M5 14h3.2M15.8 14H19" />
    </>
  ),
  lake: (
    <>
      <path d="M3.6 12.6c-.6-3.4 2.2-6.8 6-6.8 2.4 0 3.2 1.2 5 1.2 3.3 0 5.8 2.2 5.8 5.3 0 3.6-3.4 5.9-7.8 5.9-3.9 0-7.5-1.6-9-5.6Z" />
      <path d="M8.2 11c.9 0 1.3-.7 2.1-.7s1.2.7 2.1.7 1.3-.7 2.1-.7 1.2.7 2 .7" />
      <path d="M8.8 14.4c.8 0 1.1-.6 1.9-.6s1.1.6 1.9.6 1.1-.6 1.9-.6 1.1.6 1.9.6" />
    </>
  ),
  lightning: (
    <>
      <path d="M13.6 2.8 5.6 13.4h5.6l-1.1 7.8 8.4-11.2h-5.6Z" />
    </>
  ),
  mountainside: (
    <>
      <path d="M2.5 20.5 12 4.5l9.5 16Z" />
      <circle cx="17.7" cy="14.2" r="2.1" {...DOT} stroke="none" />
    </>
  ),
  observer: (
    <>
      <circle cx="8.2" cy="7.8" r="3.2" />
      <path d="M2.6 20.2c.6-3.2 2.8-5.2 5.6-5.2s5 2 5.6 5.2" />
      <path d="M15.4 8.4h6.4l-1.2 2.8h-4Z" />
      <path d="M16.2 11.2h4.4v9.2h-4.4Z" />
      <path d="M16.2 14.6h1.8M16.2 17.4h1.8" />
    </>
  ),
  picks: (
    <>
      <path d="m12 3.4 2.6 5.4 5.9.8-4.3 4.2 1 5.9L12 16.8l-5.2 2.9 1-5.9L3.5 9.6l5.9-.8Z" />
    </>
  ),
  public_land: (
    <>
      <path d="m9 3.4-4.5 6.6h2.7l-3.8 5.8h11.2L10.8 10h2.7Z" />
      <path d="M9 15.8v3.4" />
      <path d="m17.2 9.2-3 4.4h1.8l-2.4 3.8h7.2L18.4 13.6h1.8Z" />
      <path d="M17.2 17.4v1.8M2.8 20.8h18.4" />
    </>
  ),
  river_gauge: (
    <>
      <path d="M4.5 3.5h5v17h-5Z" />
      <path d="M9.5 7h-2.2M9.5 10.5h-2.2M9.5 14h-2.2" />
      <path d="M12.6 13.2c1.2 0 1.2-1 2.4-1s1.2 1 2.4 1 1.2-1 2.4-1" />
      <path d="M12.6 17.8c1.2 0 1.2-1 2.4-1s1.2 1 2.4 1 1.2-1 2.4-1" />
    </>
  ),
  road: (
    <>
      <path d="M8.6 3.5 4 20.5M15.4 3.5 20 20.5" />
      <path d="M12 4.6v2.6M12 10.4v3M12 16.8v3.4" />
    </>
  ),
  rules: (
    <>
      <path d="M6.5 3.2h7.2l4.8 4.8v11a1.8 1.8 0 0 1-1.8 1.8H6.5a1.8 1.8 0 0 1-1.8-1.8V5a1.8 1.8 0 0 1 1.8-1.8Z" />
      <path d="M13.5 3.4V8h4.8" />
      <path d="m8.4 14.6 2.3 2.3 4.4-4.6" />
    </>
  ),
  satellite: (
    <>
      <g transform="rotate(-45 12 12)">
      <path d="M9.8 9.6h4.4v4.8H9.8Z" />
      <path d="M2.8 8.6h4.6v6.8H2.8ZM16.6 8.6h4.6v6.8h-4.6Z" />
      <path d="M7.4 12h2.4M14.2 12h2.4" />
      <path d="M12 14.4v2.4" />
      </g>
    </>
  ),
  satellite_ir: (
    <>
      <circle cx="7.4" cy="7.4" r="3.6" />
      <path d="M7.4 3.8a3.6 3.6 0 0 0 0 7.2Z" {...DOT} stroke="none" />
      <path d="M10.2 19.5h7.6a3.4 3.4 0 0 0 .4-6.8 4.7 4.7 0 0 0-8.9 1.1 2.9 2.9 0 0 0 .9 5.7Z" />
    </>
  ),
  shelter: (
    <>
      <path d="M3.2 7.2 20.8 12.8" />
      <path d="M5.2 7.8v12.7M18.8 12.2v8.3M2.5 20.5h19" />
      <path d="M8.6 16.6h7" />
    </>
  ),
  smoke: (
    <>
      <path d="M4 20.5h16" />
      <path d="M6.8 17c-2-1.6 2-2.8 0-4.6s2-2.8 0-4.6" />
      <path d="M12 17c-2.2-1.8 2.2-3.2 0-5s2.2-3.2 0-5-.2-2.4 0-3.6" />
      <path d="M17.2 17c-2-1.6 2-2.8 0-4.6s2-2.8 0-4.6" />
    </>
  ),
  snow_ground: (
    <>
      <path d="M2.5 20.5c3-4.2 6.2-5.8 9.5-5.8s6.5 1.6 9.5 5.8Z" />
      <path d="M12 3.4v8.4M8.4 5.5l7.2 4.7M8.4 10.2l7.2-4.7" />
    </>
  ),
  stocked: (
    <>
      <path d="M6.2 9.4c1.8-2.8 4.2-4.1 6.8-4.1 2.4 0 4.2 1.5 5.1 4.1-.9 2.6-2.7 4.1-5.1 4.1-2.6 0-5-1.3-6.8-4.1Z" />
      <path d="M6.2 9.4 2.6 6.2v6.4Z" />
      <circle cx="15.8" cy="8.6" r=".95" {...DOT} stroke="none" />
      <path d="M17 15.2v5.6M14.2 18h5.6" />
    </>
  ),
  temp_ahead: (
    <>
      <g transform="translate(-4 0)">
      <path d="M14 14.2V5a2 2 0 0 0-4 0v9.2a3.8 3.8 0 1 0 4 0Z" />
      <path d="M12 9v7.5" />
      </g>
      <circle cx="17.2" cy="16" r="4.2" />
      <path d="M17.2 13.6V16l1.7 1.3" />
    </>
  ),
  town: (
    <>
      <path d="M2.5 20.5h19" />
      <path d="M4.2 20.5v-7.1L7.6 10l3.4 3.4v7.1" />
      <path d="M6.3 20.5v-3h2.6v3" />
      <path d="M13.4 20.5V7.5h6.4v13" />
      <path d="M15.6 10.8h2M15.6 14h2" />
    </>
  ),
  trout: (
    <>
      <path d="M7.2 9.6c1.9-2.9 4.4-4.3 7.1-4.3 2.5 0 4.3 1.6 5.3 4.3-1 2.7-2.8 4.3-5.3 4.3-2.7 0-5.2-1.4-7.1-4.3Z" />
      <path d="M7.2 9.6 3.4 6.4v6.4Z" />
      <circle cx="11.8" cy="8.6" r=".85" {...DOT} stroke="none" />
      <circle cx="14.4" cy="10.7" r=".85" {...DOT} stroke="none" />
      <circle cx="16.9" cy="8.4" r=".85" {...DOT} stroke="none" />
      <path d="M2.8 19.4c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1" />
    </>
  ),
  zone_avalanche: (
    <>
      <path d="M3.8 8.2 10.5 4l9.7 3.4-.9 9.2-7.6 3.8-7.8-2.8Z" strokeDasharray="2.2 2.6" />
      <path d="M7.8 16.4h8.4V9.6Z" />
    </>
  ),
} as const satisfies Record<string, ReactNode>;

export type MapLegendNewGlyphName = keyof typeof MAP_LEGEND_NEW_GLYPHS;
