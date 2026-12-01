# Fishing dashboards

Shared row model: `FishingWaterRow` in `src/lib/fishing/fishing-waters.ts`.

## Freshwater (`/fishing/freshwater`)

State and tab filters; rows from USGS, NY Open Data, DEC GIS, state PFBC loaders, and angler parking. `FreshwaterBoard` renders the table; map pins use `assembleFreshwaterRows` via `map-places.ts`.

## Saltwater (`/fishing/saltwater`)

- **Conditions** — five NY Bight CO-OPS stations (`tide-stations.ts`); Great Kills default; no combined “All tides” view.
- **Coastal places** — same GIS sources as the Fishing map’s saltwater legend (NJ/CT/RI/ME/MA coastal access, advisories, ocean areas, reefs, NOAA tide catalog, coastal boat launches and piers, plus curated Staten Island shore spots). Loaded at state zoom 12 via `saltwater-waters-gis.ts`.
- **Tide column** — nearest CO-OPS station; links to this board when one of the five picker stations, otherwise NOAA (no invented predictions).

Honest **Link only** in Source for layers without live readings on the board (ocean areas, reefs, consumption advisories).