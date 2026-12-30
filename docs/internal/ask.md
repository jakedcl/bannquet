# Ask Bannquet

A small public chatbot at `/ask`. It answers questions about mountains, weather, snow, rivers, fishing, and webcams using the same read-only tools as `/api/mcp` (`src/lib/mcp/tools`). Tool functions run in-process. There is no sign-in and no member or community data. Each answered request writes one `ask_usage` row (timestamp, tokens, estimated USD, model, tool-call count). No question text, IP, or user data.

The page is linked from the footer. It is not in the main navbar.

## Model and keys

- Model constant: `ASK_MODEL` in `src/lib/ask/config.ts` (`gpt-6-luna`).
- Provider: `@ai-sdk/openai`, key `OPENAI_API_KEY`.
- Kill switch: Ask is **off unless** `ASK_ENABLED=1`. Unset is the safe default.

Weather pages still work with no keys. `/ask` shows that Ask is off when the flag is unset.

## Limits

Per-IP and per-instance limits stay in memory, same style as the MCP rate limit. The daily cap is shared in Postgres.

- 10 requests per minute per IP, 60 per minute across all IPs.
- Request bodies over 16 KB are rejected.
- Each question is at most 500 characters; a chat is at most 12 messages and 4,000 characters of text.
- At most 5 model steps and 5 tool calls per answer.
- At most 800 output tokens.
- Daily cap: 200 requests or about $1 of estimated token spend (`ASK_DAILY_REQUEST_CAP`, `ASK_DAILY_SPEND_USD_CAP`). The day rolls at UTC midnight. The check is one indexed `COUNT`/`SUM` on `ask_usage`, reused in memory for 45 seconds. If that read fails, Ask returns unavailable instead of answering without a cap.
- `/admin` shows today's requests and estimated $, the last 7 days, this UTC month, and the cap.

The system prompt limits answers to Bannquet outdoor data, requires source names and links from tool results, and forbids invented numbers. Weekend questions use the full NWS 7-day periods. Fishing questions use the gauge's Calculated flow verdict when there is one. Answers render as markdown: bold, lists, and links.

## Env vars Jake needs to set

Do not commit keys.

| Variable | Preview | Production | Development |
| --- | --- | --- | --- |
| `OPENAI_API_KEY` | yes, to turn Ask on | yes, to turn Ask on | yes, for local chat |
| `ASK_ENABLED` | `1` to turn Ask on | `1` to turn Ask on | `1` for local chat |

Leave `ASK_ENABLED` unset to keep Ask off.
