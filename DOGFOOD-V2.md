# DOGFOOD-V2 - bcrp-cli

**Date**: 2026-04-23
**Tester**: codex crest-alpha
**DNI tested**: 71239256
**RUC tested**: 10712392567
**Commands exercised**: 10 command surfaces, 92 total invocations

## Summary

- Commands working: 10/10 implemented BCRP command surfaces
- Fixes applied: 3 commits
- Blockers documented: 6
- Scope mismatch: the repo currently implements BCRPData only. DNI, RUC, SUNARP, SUNEDU, JNE, OSCE, MTC, and SUTRAN command families are not present in this CLI.

## Per-command results

### `bcrp-cli --help`

- Status: works
- Runs: `bcrp-cli --help`, exit 0, 68 ms, 2434 bytes, 58 lines
- Real output (trimmed):
  ```text
  USAGE
    bcrp-cli [options] [command]
  COMMANDS
    doctor
    fx
    inflation
    metadata
    schema
    series
    status (whoami)
  EXAMPLES
    bcrp-cli series get PN01273PM --from 2026-1 --to 2026-3 --json
  ```
- Issues found: leaf command help originally hid inherited global flags and had no examples.
- Fixes applied: `5d74927` added inherited global flags and examples to leaf command help. `e555c84` restored help exit code 0 after the parse-error wrapper.
- Blockers: none.

### `bcrp-cli --version`

- Status: works
- Runs: `bcrp-cli --version`, exit 0, 52 ms, one line
- Real output:
  ```text
  0.1.0
  ```
- Issues found: none.
- Fixes applied: none.
- Blockers: none.

### `bcrp-cli status` and `bcrp-cli whoami`

- Status: works
- Runs:
  - `bcrp-cli status --json`, exit 0, 330 ms, JSON object, 542 bytes
  - `bcrp-cli status --dry-run --json`, exit 0, 53 ms, JSON object, 363 bytes
  - `bcrp-cli whoami --json`, exit 0, 335 ms, JSON object, 542 bytes
- Real output (trimmed):
  ```json
  {"ok":true,"status":"ok","auth":"public-no-auth","checks":[{"name":"auth","ok":true,"detail":"public-no-auth"},{"name":"bcrpdata-api-docs","ok":true,"detail":"HTTP 200"},{"name":"metadata-url","ok":true,"detail":"https://estadisticas.bcrp.gob.pe/estadisticas/series/metadata"}]}
  ```
- Issues found: unknown options such as `--dni` originally emitted plain stderr and exit 1 even with `--json`.
- Fixes applied: `5d74927` makes commander parse errors emit JSON with exit 2 when `--json` or piped mode is active.
- Blockers: DNI lookups are not in this BCRP-only CLI.

### `bcrp-cli doctor`

- Status: works
- Runs:
  - `bcrp-cli doctor --json`, exit 0, 338 ms, JSON object, 542 bytes
  - `bcrp-cli doctor --check network --json`, exit 0, 330 ms, JSON object, 542 bytes
  - `bcrp-cli doctor --check bogus --json`, originally exit 0, fixed to exit 2 with JSON validation error
- Real output (trimmed):
  ```json
  {"ok":true,"status":"ok","auth":"public-no-auth","checks":[{"name":"auth","ok":true,"detail":"public-no-auth"},{"name":"bcrpdata-api-docs","ok":true,"detail":"HTTP 200"}]}
  ```
- Issues found: `--check` accepted invalid values and was ignored.
- Fixes applied: `7bc978d` validates `--check` values and returns `VALIDATION_ERROR` for invalid values.
- Blockers: `--check network`, `--check metadata`, and `--check aliases` are validated but still run the same status probe. Real filtering should be implemented or the option should be removed.

### `bcrp-cli schema <resource>`

- Status: partial
- Runs:
  - `bcrp-cli schema doctor --json`, exit 0, 54 ms, JSON schema object
  - `bcrp-cli schema error --json`, exit 0, 51 ms, JSON schema object
  - `bcrp-cli schema fx --json`, exit 0, 60 ms, JSON schema object
  - `bcrp-cli schema inflation --json`, exit 0, 52 ms, JSON schema object
  - `bcrp-cli schema metadata --json`, exit 0, 51 ms, JSON schema object
  - `bcrp-cli schema series --json`, exit 0, 51 ms, JSON schema object
  - `bcrp-cli schema inflacion --json`, exit 0 after fix
  - `bcrp-cli schema tc --json`, exit 0 after fix
  - `bcrp-cli schema sanciones --json`, exit 6 unsupported
  - `bcrp-cli schema deuda --json`, exit 6 unsupported
  - `bcrp-cli schema vehiculo --json`, exit 6 unsupported
- Real output (trimmed):
  ```json
  {"ok":true,"entity":"inflation","format":"json-schema","schemaVersion":"0.1.0","schema":{"$id":"https://schemas.crafter.run/bcrp-cli/inflation-result.json"}}
  ```
- Issues found: friendly aliases such as `inflacion`, `tc`, and `dolar` were missing. Missing resource errors originally emitted plain text with exit 1.
- Fixes applied: `5d74927` adds BCRP-friendly schema aliases and JSON parse errors.
- Blockers: aliases requested for non-BCRP resources remain unsupported because the commands and endpoints do not exist in this repo.

### `bcrp-cli series get <codes...>`

- Status: works, with upstream flakiness
- Runs:
  - `bcrp-cli series get PN01288PM --from 2021-01 --to 2021-12 --json`, exit 0, 339 ms, JSON object, 1832 bytes
  - `bcrp-cli series get PD04638PD --from 2026-04-01 --to 2026-04-22 --json`, exit 0, 337 ms, JSON object, 1838 bytes
  - `bcrp-cli series get PD04637PD-PD04638PD --from 2026-04-01 --to 2026-04-22 --json`, exit 0, 333 ms, JSON object, 3213 bytes
  - `bcrp-cli series get PD04638PD --from 2026-04-20 --to 2026-04-22 --output ndjson`, first run hit upstream 403, retry exit 0 with 2 NDJSON rows
- Real output (trimmed):
  ```json
  {"ok":true,"dryRun":false,"status":"ok","request":{"codes":["PD04638PD"],"from":"2026-04-20","to":"2026-04-22"},"series":[{"code":"PD04638PD","observations":[{"period":"20.Abr.26","date":"2026-04-20","value":3.43592857142857},{"period":"21.Abr.26","date":"2026-04-21","value":3.43807142857143}]}]}
  ```
- Issues found: BCRP intermittently returned HTTP 403 for the same daily range. Error output remained valid JSON.
- Fixes applied: help and parse-error fixes in `5d74927`.
- Blockers: need a BCRP-specific strategy for transient 403 versus permanent invalid date-range 403. Retrying every 403 would slow real validation failures.

### `bcrp-cli fx usd`

- Status: works, with upstream flakiness
- Runs:
  - `bcrp-cli fx usd --side sell --latest --json`, initially exit 1 due transient BCRP 403, retry exit 0, 362 ms, JSON object, 2409 bytes
  - `bcrp-cli fx usd --side buy --latest --json`, initially exit 1 due transient BCRP 403, retry exit 0, 353 ms, JSON object, 2449 bytes
  - `bcrp-cli fx usd --side sell --from 2026-04-01 --to 2026-04-22 --json`, exit 0, 335 ms, JSON object, 1273 bytes
  - `bcrp-cli fx usd --side sell --latest --dry-run --json`, exit 0, 65 ms, JSON object, 368 bytes
- Real output (trimmed):
  ```json
  {"ok":true,"dryRun":false,"status":"ok","pair":"USD/PEN","kind":"interbank","side":"sell","seriesCode":"PD04638PD","latest":{"period":"21.Abr.26","date":"2026-04-21","value":3.43807142857143,"unit":"PEN_PER_USD"}}
  ```
- Issues found: transient BCRP 403 on latest window. Unsupported values such as `--side nonexistent-value` correctly exit 2 with JSON validation error.
- Fixes applied: help and parse-error fixes in `5d74927`.
- Blockers: same transient 403 issue as `series get`.

### `bcrp-cli inflation latest`

- Status: works
- Runs:
  - `bcrp-cli inflation latest --indicator headline --json`, exit 0, 333 ms, JSON object, 386 bytes
  - `bcrp-cli inflation latest --indicator cpi --json`, exit 0, 346 ms, JSON object, 380 bytes
  - `bcrp-cli inflation latest --indicator headline --dry-run --json`, exit 0, 53 ms, JSON object, 314 bytes
- Real output (trimmed):
  ```json
  {"ok":true,"dryRun":false,"status":"ok","indicator":"headline","seriesCode":"PN01273PM","latest":{"period":"Mar.2026","date":"2026-03","value":3.80454581291585,"unit":"PERCENT_12M"}}
  ```
- Issues found: none in command behavior. Help lacked examples before fix.
- Fixes applied: `5d74927`.
- Blockers: none.

### `bcrp-cli metadata search <query>`

- Status: works
- Runs:
  - `bcrp-cli metadata search inflacion --frequency monthly --limit 5 --json`, exit 0, 1135 ms, JSON object, 2784 bytes
  - `bcrp-cli metadata search PN01288PM --limit 2 --json`, exit 0, 1006 ms, JSON object, 858 bytes
  - `bcrp-cli metadata search inflacion --frequency monthly --limit 5 --dry-run --json`, exit 0, 54 ms, JSON object, 350 bytes
  - `bcrp-cli metadata search inflacion --frequency monthly --limit 2 --output ndjson`, exit 0, 1035 ms, 2 NDJSON rows
- Real output (trimmed):
  ```json
  {"ok":true,"dryRun":false,"status":"ok","query":"inflacion","count":5,"results":[{"code":"PN01250PM","category":"Tipo de cambio real","frequency":"monthly","name":"Inflación USA"}]}
  ```
- Issues found: metadata reads are consistently slower than direct series reads because there is no cache.
- Fixes applied: help and parse-error fixes in `5d74927`.
- Blockers: metadata cache remains open from the prior implementation status.

## Edge-case results

| Command | Expected | Observed after fixes |
|--------|----------|----------------------|
| `bcrp-cli status --dni 123 --json` | validation error | exit 2, valid JSON, unknown option |
| `bcrp-cli metadata search sanciones --ruc 12345 --json` | validation error | exit 2, valid JSON, unknown option |
| `bcrp-cli schema marciano --json` | unsupported | exit 6, valid JSON |
| `bcrp-cli series get abc --json` | validation error | exit 2, valid JSON |
| `bcrp-cli metadata search inflacion --frequency dailyish --json` | validation error | exit 2, valid JSON |
| `bcrp-cli metadata search inflacion --limit 0 --json` | validation error | exit 2, valid JSON |
| `bcrp-cli series get --json` | validation error | exit 2, valid JSON |
| `bcrp-cli schema --json` | validation error | exit 2, valid JSON after fix |
| `bcrp-cli marciano --json` | validation error | exit 2, valid JSON after fix |

## Output format checks

| Check | Result |
|------|--------|
| Pretty/table versus JSON for `series get` | Same observations, different presentation |
| JSON versus NDJSON for `series get` | Same row data when upstream succeeds |
| JSON versus NDJSON for `metadata search` | Same result rows, NDJSON emits one row per line |
| Piped mode without `--json` | stdout auto-emits one JSON object |
| `--json` stdout and stderr | stdout is data JSON only, next-step hints are JSON lines on stderr |
| NDJSON validation | `jq -c .` validates each line when upstream succeeds |
| JSON error validation | `bcrp-cli marciano --json | jq -c .` validates |

## Fixes applied this session

| Commit | Area | Change |
|--------|------|--------|
| `5d74927` | cli | Added inherited global flags to subcommand help, examples for leaf commands, BCRP-friendly schema aliases, and JSON commander errors |
| `e555c84` | cli | Preserved exit 0 for commander help and version paths |
| `7bc978d` | doctor | Validated `--check` option values |

## Blockers for Hunter's review

| Severity | Area | Description | Suggested fix |
|----------|------|-------------|---------------|
| high | scope | Prompt asks for DNI/RUC and multiple Peru portals, but this repo only implements BCRPData public series | Decide whether `bcrp-cli` should stay BCRP-only or become a broader Peru portal CLI |
| high | missing commands | SUNARP vehicle, SUNEDU grado, JNE candidates, OSCE/SEACE sanciones, MTC/SUTRAN license commands do not exist | Add command specs and recon before implementation |
| medium | BCRP HTTP | BCRP intermittently returns 403 for daily ranges that later succeed | Add targeted fallback for latest daily series, or classify 403 body and date ranges before retrying |
| medium | doctor | `doctor --check <scope>` validates values but does not filter checks | Implement scoped checks or remove the scope flag |
| medium | metadata | Metadata search downloads full metadata on every non-dry-run invocation | Add cache with explicit `--refresh` behavior |
| low | schemas | Schemas are shallow and do not describe nested observation/result objects | Expand schemas before npm publish |

## Recommendations

- Ship to npm: needs work.
- Next user-visible improvement: metadata cache, then scoped `doctor --check`.
- First tripwire for a new user: non-BCRP examples such as DNI/RUC, SUNARP, and OSCE are not commands in this package.
- Keep BCRP-only scope unless the repo is renamed or the CLI surface is explicitly expanded.
