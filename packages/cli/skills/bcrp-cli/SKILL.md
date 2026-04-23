---
name: bcrp-cli
description: Query official public BCRPData macroeconomic series, exchange rates, inflation indicators, and metadata from an agent-first CLI.
---

# bcrp-cli

Use `bcrp-cli` when you need official public BCRPData macroeconomic series from Peru.

## Quick commands

```bash
bcrp-cli status --json
bcrp-cli schema series --json
bcrp-cli metadata search inflacion --frequency monthly --limit 10 --json
bcrp-cli series get PD04638PD --from 2026-04-01 --to 2026-04-22 --json
bcrp-cli fx usd --side sell --latest --json
bcrp-cli inflation latest --indicator headline --json
```

## Output shapes

`series get` returns:

```json
{
	"ok": true,
	"dryRun": false,
	"status": "ok",
	"request": { "codes": ["PD04638PD"], "from": "2026-04-01", "to": "2026-04-22" },
	"series": [{ "code": "PD04638PD", "observations": [] }],
	"provenance": { "source": "BCRPData", "official": true }
}
```

`metadata search` returns:

```json
{
	"ok": true,
	"query": "inflacion",
	"count": 10,
	"results": [{ "code": "PN01273PM", "frequency": "monthly" }]
}
```

Use `--output ndjson` when you need observation rows streamed one per line.

