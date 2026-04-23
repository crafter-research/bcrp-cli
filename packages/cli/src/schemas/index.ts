export const SCHEMAS = {
	series: {
		$id: "https://schemas.crafter.run/bcrp-cli/series-result.json",
		type: "object",
		required: ["ok", "dryRun", "status", "request", "series", "provenance", "meta"],
		properties: {
			ok: { type: "boolean" },
			dryRun: { type: "boolean" },
			status: { enum: ["ok", "empty", "invalid", "would-fetch", "source_unavailable"] },
			request: { type: "object" },
			series: { type: "array" },
			provenance: { type: "object" },
			meta: { type: "object" },
		},
	},
	fx: {
		$id: "https://schemas.crafter.run/bcrp-cli/fx-result.json",
		type: "object",
		required: ["ok", "dryRun", "status", "pair", "kind", "side", "seriesCode", "latest"],
		properties: {
			pair: { const: "USD/PEN" },
			kind: { enum: ["interbank", "nominal", "close", "average"] },
			side: { enum: ["buy", "sell", "mid", "auto"] },
			seriesCode: { type: ["string", "null"] },
			latest: { type: ["object", "null"] },
			history: { type: "array" },
		},
	},
	inflation: {
		$id: "https://schemas.crafter.run/bcrp-cli/inflation-result.json",
		type: "object",
		required: ["ok", "dryRun", "status", "indicator", "seriesCode", "latest", "provenance"],
		properties: {
			indicator: { enum: ["headline", "core", "expectations", "cpi"] },
			seriesCode: { type: "string" },
			latest: { type: ["object", "null"] },
			provenance: { type: "object" },
		},
	},
	metadata: {
		$id: "https://schemas.crafter.run/bcrp-cli/metadata-result.json",
		type: "object",
		required: ["ok", "dryRun", "status", "query", "count", "results", "provenance"],
		properties: {
			query: { type: "string" },
			count: { type: "number" },
			results: { type: "array" },
			provenance: { type: "object" },
		},
	},
	error: {
		$id: "https://schemas.crafter.run/bcrp-cli/error.json",
		type: "object",
		required: ["ok", "error"],
		properties: {
			ok: { const: false },
			error: {
				type: "object",
				required: ["code", "message"],
			},
		},
	},
	doctor: {
		$id: "https://schemas.crafter.run/bcrp-cli/doctor-result.json",
		type: "object",
		required: ["ok", "status", "checks", "meta"],
		properties: {
			ok: { type: "boolean" },
			status: { enum: ["ok", "degraded"] },
			checks: { type: "array" },
			meta: { type: "object" },
		},
	},
} as const;

export type SchemaName = keyof typeof SCHEMAS;

export const SCHEMA_NAMES = Object.keys(SCHEMAS) as SchemaName[];
