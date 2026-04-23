# DOGFOOD

## Blocks Used

| Block | Purpose |
|---|---|
| detect | TTY, JSON mode, CI, color detection |
| json-mode | Human, JSON, and NDJSON output |
| next-steps | Structured stderr next-step hints |
| global-flags | Standard agent-first global flags |
| error-map | Typed errors and exit codes |
| argv | `--params` JSON parsing |
| banner | TTY-only logo and tagline |
| xdg-paths | Future cache and state path conventions |
| open-url | Cross-platform URL opener reserved for docs flows |
| trust-ladder | Read-only trust classification |
| audit-log | Reserved no-op for v0.1.0 read-only operations |
| killswitch | Reserved no-op for v0.1.0 read-only operations |

## What Worked

- Official JSON series endpoint returned stable `config.series` and `periods`.
- Official metadata page exposed the CSV URL directly.
- Metadata endpoint returned 16,946 rows.
- Metadata confirmed FX aliases `PD04637PD` and `PD04638PD`.
- Metadata confirmed current inflation aliases `PN01273PM`, `PN01277PM`, `PD12912AM`, and `PN38705PM`.
- `--output ndjson` works for series observation rows.

## Issues Found

- Metadata CSV says `charset='utf-8'`, but the body decodes correctly as ISO-8859-1.
- Daily FX requests can return 403 when `--to` extends past the latest available source observation.
- `PN01288PM` is present in old examples, but metadata marks it discontinued through Dic-2021. It is not used as the current inflation shortcut.
- No rate-limit headers were observed in dogfood responses.
- `webctl lint` passed, but the supplied home-page IR includes two write-classified analytics operations from the original recon.

## Commands Tested

### status

```bash
bun bcrp-cli status --json
```

Output excerpt:

```json
{"ok":true,"status":"ok","auth":"public-no-auth","checks":[{"name":"auth","ok":true,"detail":"public-no-auth"},{"name":"bcrpdata-api-docs","ok":true,"detail":"HTTP 200"},{"name":"metadata-url","ok":true,"detail":"https://estadisticas.bcrp.gob.pe/estadisticas/series/metadata"}]}
```

### series get

```bash
bun bcrp-cli series get PD04638PD --from 2026-04-01 --to 2026-04-22 --json
```

Output excerpt:

```json
{"ok":true,"dryRun":false,"status":"ok","request":{"codes":["PD04638PD"],"from":"2026-04-01","to":"2026-04-22","lang":"esp"},"series":[{"code":"PD04638PD","name":"Tipo de cambio - TC Interbancario (S/ por US$) - Venta","frequency":"daily","observations":[{"period":"01.Abr.26","date":"2026-04-01","value":3.459}]}]}
```

### fx usd

```bash
bun bcrp-cli fx usd --side sell --latest --json
```

Output excerpt:

```json
{"ok":true,"dryRun":false,"status":"ok","pair":"USD/PEN","kind":"interbank","side":"sell","seriesCode":"PD04638PD","latest":{"period":"21.Abr.26","date":"2026-04-21","value":3.43807142857143,"unit":"PEN_PER_USD"}}
```

### inflation latest

```bash
bun bcrp-cli inflation latest --indicator headline --json
```

Output excerpt:

```json
{"ok":true,"dryRun":false,"status":"ok","indicator":"headline","seriesCode":"PN01273PM","latest":{"period":"Mar.2026","date":"2026-03","value":3.80454581291585,"unit":"PERCENT_12M"}}
```

### metadata search

```bash
bun bcrp-cli metadata search inflacion --frequency monthly --limit 3 --json
```

Output excerpt:

```json
{"ok":true,"dryRun":false,"status":"ok","query":"inflacion","count":3,"results":[{"code":"PN01250PM","category":"Tipo de cambio real","group":"Inflación de socios comerciales","name":"Inflación USA","frequency":"monthly"}]}
```

### schema

```bash
bun bcrp-cli schema series --json
```

Output excerpt:

```json
{"ok":true,"entity":"series","format":"json-schema","schemaVersion":"0.1.0"}
```

## Performance

| Command | Approx latency |
|---|---:|
| status | 515 ms |
| series get | 507 ms |
| fx usd | 1.0 s |
| inflation latest | 543 ms |
| metadata search | 869 ms |
| schema | under 50 ms |

## Rate limits observed

No rate-limit headers were observed. BCRP sent `Cache-Control: no-store`, `Pragma: no-cache`, and no `Retry-After` during successful requests.

## webctl validation

```bash
webctl lint packages/cli/webctl.json
```

Output:

```text
Valid IR: www-bcrp-gob-pe (www-bcrp-gob-pe)
Operations: 5 (3 read, 2 write)
Endpoints: 5 HTTP
```

## Next iteration

- Add local cache for metadata and latest reads.
- Add richer schema definitions for every nested object.
- Add mixed-frequency detection before multi-series calls by joining metadata.
- Add optional `metadata show <code>`.
- Add a small test suite around period parsing and metadata CSV parsing.
