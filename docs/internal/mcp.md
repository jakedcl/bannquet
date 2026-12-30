# Bannquet MCP server

Read-only Model Context Protocol server for AI apps. Endpoint: `https://www.bannquet.com/api/mcp` (Streamable HTTP). No sign-in.

Tool logic lives in `src/lib/mcp/` so a later chatbot can reuse it. The route is `src/app/api/mcp/route.ts`. Ask Bannquet (`/ask`) calls the same tool functions in-process; see `docs/internal/ask.md`.

## Tools

| Tool | What it returns |
| --- | --- |
| `search_places` | Mountains, peaks, river gauges, freshwater spots, saltwater spots, and webcams by name. |
| `find_nearby` | The same kinds, plus tide stations, near a latitude and longitude. |
| `get_mountain_conditions` | Full NWS 7-day forecast periods, mountain forecast, alerts, avalanche, snow, nearby stations, forecaster discussion, NBM model amounts, sun/moon, and county drought. |
| `get_river_gauge` | Latest USGS flow, height, water temperature, trend, and a Calculated flow verdict versus the daily median. |
| `get_fishing_spots` | Freshwater and saltwater spots, with the nearest tide station and the next tides. |
| `get_webcams_near` | Webcams at or near a place. A still URL only when the camera terms allow reuse. |
| `get_snow_reports` | CoCoRaHS snow reports and storm totals near a place or point. |

Each tool returns a short text summary plus compact JSON with `bannquetUrl`, `generatedAt`, `sources` (name, time, age, status), optional `notes`, and `data`.

## Scope

Read-only. No writes, OAuth, or sign-in. Community and member data are out of scope: trip posts, photos, pins, routes, profiles, peak checklists, and challenges. Search uses the cached catalog shards, not `/api/search`.

## Webcam terms

A `stillUrl` is returned only when `terms === 'reuse-ok'` and `presentation !== 'link'`. Ask-first, link-only, and any other terms return the operator `viewUrl` and the Bannquet webcam page. Embed URLs are never returned.

## Limits

- In-memory rate limit per instance: 60 requests per minute per IP (starts full, so a burst of 20 passes), 600 requests per minute across all IPs.
- Request bodies over 16 KB are rejected.
- Over the limit: HTTP 429 with `Retry-After`.
- Optional kill switch: `MCP_DISABLED=1` makes `/api/mcp` return 404.
- Catalog reads reuse the existing cached loaders. Tool answers are memoized in memory (5 minutes for search, nearby, conditions, and webcams; 10 minutes for fishing; 1 hour for snow reports; 30 minutes for discussion).

National Blend of Models snow and water amounts are always marked as model.

## Client setup

Production setup works only after this ships to `main`.

**Claude** (claude.ai, Desktop, mobile): Settings, then Connectors, then Add custom connector, and paste `https://www.bannquet.com/api/mcp` with no authentication. Claude connects from Anthropic's cloud, so the server must be public HTTPS on port 443. [Claude Help Center](https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp).

**ChatGPT:** Plugins, the plus button, Add custom MCP server, connection Public endpoint, URL `https://www.bannquet.com/api/mcp`, authentication none. Availability depends on the plan and workspace settings. [OpenAI, Connect and test your plugin](https://developers.openai.com/apps-sdk/deploy/connect-chatgpt).

**Cursor:** add to `~/.cursor/mcp.json`:

```json
{ "mcpServers": { "bannquet": { "url": "https://www.bannquet.com/api/mcp" } } }
```

[`mcp-handler` client guide](https://github.com/vercel/mcp-handler/blob/main/docs/CLIENTS.md).
