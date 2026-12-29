# Backcountry PMTiles (phase 1, track B proof)

Offline vector tiles for official backcountry GIS (trails, sites, public land). Live viewport fetches stay the default; static tiles are opt-in via env.

## Build

```bash
npm run tiles:backcountry
```

Requires network (ArcGIS upstream) and `tippecanoe` on `PATH`. Outputs under `dist/backcountry-tiles/`:

- `backcountry.pmtiles` — vector tiles (`bcpoints` with `-r1` so points are not dropped at low zoom; `bclines` / `bcpoly` may simplify)
- `backcountry-counts.json` — `featureCountByKind` plus `legendCounts` for the map legend
- `source-cache/` — per-upstream GeoJSON snapshots from the last good fetch (workflow artifact); used when an ArcGIS host flakes so the weekly build can still publish

Optional env:

- `BACKCOUNTRY_TILE_GRID_STEP` — grid cell size in degrees (default `1`)
- `BACKCOUNTRY_TILE_PREVIEW_COPY=1` — copy outputs to `public/backcountry-tiles-preview/` when the PMTiles file is ≤ 4 MB (gitignored)

GitHub Actions: `.github/workflows/backcountry-tiles.yml` (weekly + `workflow_dispatch`).

## Runtime flag

Set **one** public base URL (directory that will hold both files):

- `NEXT_PUBLIC_BACKCOUNTRY_PMTILES_URL` or `NEXT_PUBLIC_BACKCOUNTRY_TILES_BASE_URL`

Example: `https://tiles.example.com/backcountry/v1` → fetches `…/backcountry.pmtiles` and `…/backcountry-counts.json`.

When unset, the backcountry map keeps using `/api/backcountry/viewport`. Crew pins from `/api/backcountry/community` still load in PMTiles mode.

## R2 upload (optional in CI)

Configure repository secrets (skip upload when any are missing):

| Secret / var | Purpose |
| --- | --- |
| `R2_ACCOUNT_ID` | Cloudflare account id |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | R2 API token (S3-compatible) |
| `R2_BUCKET` | Bucket name |
| `R2_BACKCOUNTRY_PREFIX` (variable, optional) | Key prefix, default `backcountry/v1/` |

Point `NEXT_PUBLIC_BACKCOUNTRY_PMTILES_URL` at the public HTTPS URL for that prefix (custom domain or `r2.dev` subdomain).

## Licence notes (copy / redistribute as tiles)

Always keep attribution on `/sources` and map credits; this is a practical summary, not legal advice.

| Source | Upstream | Copy & redistribute |
| --- | --- | --- |
| **PAD-US** | USGS GAP PAD-US 4 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/); USGS recommends citation (DOI [10.5066/P96WBCHS](https://doi.org/10.5066/P96WBCHS)). |
| **NYS DEC** | NY GIS MapServer | State open data; DEC trails/assets are published for public use — credit NYS DEC (site already does). No separate tile restriction found on the REST services; follow [data.ny.gov](https://data.ny.gov) terms if pulling from the catalog instead. |
| **NH GRANIT / NH DESC** | UNH hosted + NHView | Public agency recreation/fire data; credit GRANIT and NH DESC. NH open data policy generally permits reuse with attribution. |
| **VT ANR** | Vermont ANR ArcGIS | State open GIS; credit VT ANR. |
| **MassGIS / MA DCR** | MassGIS AGOL | [Massachusetts Open Data License](https://www.mass.gov/info-details/massgis-data-downloads) (attribution, no endorsement). |
| **Appalachian Trail (NPS / ATC)** | NPS FeatureServer | Federal open data; credit NPS and ATC (already on map). NPS data typically public domain where applicable. |
| **USDA Forest Service** | apps.fs.usda.gov ArcGIS | Federal recreation/trails; credit USDA FS. FS geospatial data generally open with attribution. |

**Cloudflare R2 free tier:** R2 requires adding a [pay-as-you-go R2 subscription](https://developers.cloudflare.com/r2/get-started/) with a payment method on the Cloudflare account (often described as verification if you stay within free usage). Included monthly: **10 GB-month** Standard storage, **1M** Class A ops, **10M** Class B ops, **free egress** to the Internet ([pricing](https://developers.cloudflare.com/r2/pricing/)).