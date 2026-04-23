# bcrp-cli Agent Context

## The agent is not a trusted operator

This CLI reads public BCRPData statistical series. It does not authenticate, mutate portal state, or provide financial advice. Agents should still validate inputs and preserve provenance because macro data can affect accounting, treasury, lending, and reporting workflows.

## Architecture

- HTTP client: `src/lib/http.ts`, fetch with conservative retry for idempotent reads.
- Series adapter: `src/lib/bcrp.ts`, official GET API only.
- Metadata adapter: `src/lib/bcrp.ts`, official metadata CSV endpoint.
- Alias commands: `src/aliases/fx.ts` and `src/aliases/inflation.ts`, backed by metadata-confirmed series codes.
- Agent output: `src/cli/agent/json-mode.ts`, JSON and NDJSON modes.
- Help and visual system: `src/lib/ui/help.ts`, `src/lib/banner.ts`, `src/lib/ui/color.ts`.

## Auth flow

BCRPData is public-no-auth for v0.1.0.

There is no API key, browser session, cookie, OAuth, captcha, Clave SOL, DNI, or RUC credential. Personalized BCRPData lists are out of scope.

## Endpoints

- Series API: `https://estadisticas.bcrp.gob.pe/estadisticas/series/api/{codes}/json/{from}/{to}/{lang}`
- Metadata CSV: `https://estadisticas.bcrp.gob.pe/estadisticas/series/metadata`
- API docs: `https://estadisticas.bcrp.gob.pe/estadisticas/series/ayuda/api`

## Critical gotchas

- BCRP accepts one to ten series codes per request.
- Multiple series use a hyphen-separated path segment.
- Mixed-frequency requests can silently drop series that do not match the first frequency.
- Metadata CSV is ISO-8859-1 encoded and semicolon-delimited.
- BCRP may return 403 if a daily date range extends past available observations.
- Cache headers observed on API and metadata responses are no-store/no-cache.
- No rate-limit headers were observed during dogfood.

## Common failure modes

- `HTTP_ERROR` with status 403: date range likely extends past source availability, reduce `--to`.
- Empty series result: code exists but requested range has no observations, or the series is discontinued.
- `VALIDATION_ERROR`: more than ten codes, malformed series code, invalid limit, invalid frequency, or invalid alias flag.
- `SOURCE_UNAVAILABLE`: malformed JSON or upstream unavailable.

## Safe command patterns

```bash
bcrp-cli status --json
bcrp-cli schema series --json
bcrp-cli metadata search inflacion --frequency monthly --limit 10 --json
bcrp-cli series get PD04638PD --from 2026-04-01 --to 2026-04-22 --json
bcrp-cli fx usd --side sell --latest --json
bcrp-cli inflation latest --indicator headline --json
```

