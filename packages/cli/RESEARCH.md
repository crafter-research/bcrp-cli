# bcrp-cli Research

## Scope

`@crafter/bcrp-cli` v0.1.0 is a read-only adapter over official BCRPData public endpoints. It is the low-friction Andenar reference adapter for public official APIs.

## Auth

BCRPData public series API requires no auth.

No credentials are needed:

- no API key
- no OAuth
- no cookie session
- no captcha
- no DNI or RUC

## Official API

Base:

```text
https://estadisticas.bcrp.gob.pe/estadisticas/series/api/
```

GET:

```text
/estadisticas/series/api/{series}/{format}/{from}/{to}/{lang}
```

v0.1.0 uses JSON:

```text
https://estadisticas.bcrp.gob.pe/estadisticas/series/api/PD04638PD/json/2026-04-01/2026-04-22/esp
```

Response shape:

```json
{
	"config": {
		"title": "Tipo de cambio",
		"series": [{ "name": "Tipo de cambio - TC Interbancario (S/ por US$) - Venta", "dec": "3" }]
	},
	"periods": [{ "name": "01.Abr.26", "values": ["3.459"] }]
}
```

## Metadata

URL:

```text
https://estadisticas.bcrp.gob.pe/estadisticas/series/metadata
```

Observed headers:

```text
Content-disposition: filename=BCRPData-metadata-20260422-215306.csv
Content-Type: application/vnd.ms-excel; charset='utf-8'
Cache-Control: max-age=0, no-store
Pragma: no-cache
```

The body is ISO-8859-1 text despite the header. It is semicolon-delimited CSV.

Fields:

- code
- category
- group
- name
- description
- methodology
- unit
- scale
- geography
- source
- frequency
- createdAt
- publicationGroup
- publishingArea
- updatedAt
- startDate
- endDate
- memo

## Confirmed aliases

FX:

- `PD04637PD`: Tipo de cambio nominal, TC Interbancario compra, diaria.
- `PD04638PD`: Tipo de cambio nominal, TC Interbancario venta, diaria.

Inflation:

- `PN01273PM`: Inflacion, IPC var% 12 meses, mensual.
- `PN01277PM`: Inflacion, IPC sin alimentos y energia var% 12 meses, mensual.
- `PD12912AM`: Expectativa de inflacion a 12 meses, mensual.
- `PN38705PM`: IPC indice Dic.2021 = 100, mensual.

## Quirks

- Daily series may not publish every calendar day.
- Requests ending after the latest available source date can return 403.
- Discontinued inflation index series such as `PN01288PM` return metadata but no current observations.
- No rate-limit headers were observed during initial dogfood.

## Legal posture

Use official public API reads, cite BCRPData in every response, and avoid financial advice. The CLI is unofficial and not endorsed by BCRP.

