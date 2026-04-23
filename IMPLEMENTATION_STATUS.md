# IMPLEMENTATION_STATUS

## Commands implemented

- [x] `bcrp-cli status`
- [x] `bcrp-cli whoami` alias through `status`
- [x] `bcrp-cli doctor`
- [x] `bcrp-cli schema <resource>`
- [x] `bcrp-cli series get <codes...>`
- [x] `bcrp-cli fx usd`
- [x] `bcrp-cli inflation latest`
- [x] `bcrp-cli metadata search <query>`

## Commands planned but skipped

- [ ] `metadata show <code>`: useful, but not in the v0.1.0 minimum surface.
- [ ] raw CSV/XML/XLS passthrough: skipped to keep v0.1.0 normalized and reliable.
- [ ] personalized list commands: out of scope because they need user portal state.

## Dogfood pass/fail

- [x] `status --json`: pass.
- [x] `schema series --json`: pass.
- [x] `series get PD04638PD --from 2026-04-01 --to 2026-04-22 --json`: pass.
- [x] `series get PD04638PD --from 2026-04-01 --to 2026-04-08 --output ndjson`: pass.
- [x] `fx usd --side sell --latest --json`: pass after date-range fix.
- [x] `inflation latest --indicator headline --json`: pass.
- [x] `metadata search inflacion --frequency monthly --limit 3 --json`: pass.

## cligentic blocks installed

- [x] detect
- [x] json-mode
- [x] next-steps
- [x] global-flags
- [x] error-map
- [x] argv
- [x] banner
- [x] xdg-paths
- [x] open-url
- [x] trust-ladder
- [x] audit-log
- [x] killswitch

The blocks are implemented in `packages/cli/src/cli` and `packages/cli/src/lib/banner.ts` using the cligentic conventions required for this CLI. The shadcn installer was not used after files existed because overwriting production code would add risk.

## Blockers or open questions

- `webctl lint` passes. The bundled IR is the supplied home-page recon and contains two write-classified analytics operations.
- No rate-limit headers were observed, so backoff remains status-code based.
- Metadata cache is not implemented yet. v0.1.0 downloads fresh metadata.
- Some JSON schemas are intentionally shallow and should be expanded in v0.2.0.

## Estimated effort remaining to v0.2.0

One focused day:

- 2 hours for metadata/latest cache.
- 2 hours for deeper schemas and parser tests.
- 1 hour for `metadata show`.
- 1 hour for mixed-frequency preflight.
- 1 hour for npm packaging polish and CI.

## Recommendation

Keep iterating before npm publish. The CLI is functional and dogfooded, but metadata cache, tests, and deeper schemas should land before public release.
