export type GlobalFlags = {
	json: boolean;
	output: "auto" | "json" | "table" | "ndjson";
	params: string | undefined;
	dryRun: boolean;
	fields: string[] | undefined;
	lang: "esp" | "ing";
	cacheTtl: string | undefined;
	cache: boolean;
	noInput: boolean;
	quiet: boolean;
	verbose: boolean;
};

export function parseGlobalFlags(raw: Record<string, unknown> = {}): GlobalFlags {
	const output = normalizeOutput(raw.output);
	return {
		json: Boolean(raw.json ?? (output === "json" || process.env.CLI_JSON === "1")),
		output,
		params: typeof raw.params === "string" ? raw.params : undefined,
		dryRun: Boolean(raw.dryRun ?? raw["dry-run"] ?? false),
		fields:
			typeof raw.fields === "string" ? raw.fields.split(",").map((item) => item.trim()) : undefined,
		lang: raw.lang === "ing" ? "ing" : "esp",
		cacheTtl: typeof raw.cacheTtl === "string" ? raw.cacheTtl : undefined,
		cache: raw.cache !== false,
		noInput: Boolean(raw.noInput ?? raw["no-input"] ?? process.env.CI === "true"),
		quiet: Boolean(raw.quiet ?? raw.q ?? false),
		verbose: Boolean(raw.verbose ?? raw.v ?? false),
	};
}

export function getGlobalFlagDefs() {
	return [
		{ flag: "--json", description: "Emit JSON output for agents" },
		{ flag: "--output <mode>", description: "Output mode: auto, json, table, ndjson" },
		{ flag: "--params <json>", description: "Canonical JSON input for agents" },
		{ flag: "--dry-run", description: "Validate and print planned request without fetching" },
		{ flag: "--fields <csv>", description: "Select response fields in machine output" },
		{ flag: "--lang <lang>", description: "BCRP language: esp or ing" },
		{ flag: "--cache-ttl <duration>", description: "Cache TTL hint for idempotent reads" },
		{ flag: "--no-cache", description: "Bypass local cache" },
		{ flag: "--no-input", description: "Never prompt" },
		{ flag: "-q, --quiet", description: "Suppress non-essential output" },
		{ flag: "-v, --verbose", description: "Verbose logging to stderr" },
	] as const;
}

function normalizeOutput(value: unknown): GlobalFlags["output"] {
	if (value === "json" || value === "table" || value === "ndjson" || value === "auto") {
		return value;
	}
	return "auto";
}
