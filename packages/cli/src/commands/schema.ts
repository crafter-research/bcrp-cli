import { Command } from "commander";
import { emit } from "../cli/agent/json-mode.ts";
import { appError, mapError } from "../cli/foundation/error-map.ts";
import { color } from "../lib/ui/color.ts";
import { SCHEMA_NAMES, SCHEMAS, type SchemaName } from "../schemas/index.ts";
import { commandFlags } from "./shared.ts";

const SCHEMA_ALIASES: Record<string, SchemaName> = {
	serie: "series",
	series: "series",
	seriesget: "series",
	tipocambio: "fx",
	tipo_cambio: "fx",
	tc: "fx",
	dolar: "fx",
	dollar: "fx",
	fx: "fx",
	inflacion: "inflation",
	inflation: "inflation",
	ipc: "inflation",
	metadatos: "metadata",
	metadata: "metadata",
	error: "error",
	errores: "error",
	doctor: "doctor",
	status: "doctor",
	estado: "doctor",
};

export function createSchemaCommand(): Command {
	return new Command("schema")
		.description("Introspect command schemas for agents")
		.argument("<resource>", `Resource: ${SCHEMA_NAMES.join(", ")}`)
		.option("--format <format>", "json-schema or typescript", "json-schema")
		.addHelpText(
			"after",
			`
Examples:
  bcrp-cli schema series --json
  bcrp-cli schema inflacion --json
  bcrp-cli schema tc --json
`,
		)
		.action((resource: string, options, command) => {
			const flags = commandFlags(command);
			try {
				const entity = resolveSchemaName(resource);
				if (!entity) {
					throw appError("UNSUPPORTED", { resource, available: SCHEMA_NAMES });
				}
				if (options.format !== "json-schema") {
					throw appError("UNSUPPORTED", { format: options.format });
				}
				const result = {
					ok: true,
					entity,
					format: "json-schema",
					schemaVersion: "0.1.0",
					schema: SCHEMAS[entity],
				};
				emit(result, flags, renderSchema);
			} catch (error) {
				const mapped = mapError(error);
				emit(mapped.toJSON(), {
					...flags,
					output: flags.output === "auto" ? "json" : flags.output,
				});
				process.exitCode = mapped.exitCode;
			}
		});
}

function resolveSchemaName(resource: string): SchemaName | null {
	const normalized = resource.trim().toLowerCase().replace(/[-\s]/g, "_");
	if (SCHEMA_NAMES.includes(normalized as SchemaName)) return normalized as SchemaName;
	return SCHEMA_ALIASES[normalized] ?? null;
}

function renderSchema(result: Record<string, unknown>): void {
	process.stdout.write(`${color.bold("Schema")}\n`);
	process.stdout.write(`Entity: ${color.accent(String(result.entity))}\n`);
	process.stdout.write(`Format: ${String(result.format)}\n`);
	process.stdout.write(`${JSON.stringify(result.schema, null, 2)}\n`);
}
