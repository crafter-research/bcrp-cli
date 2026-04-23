import { Command } from "commander";
import { emit } from "../cli/agent/json-mode.ts";
import { appError, mapError } from "../cli/foundation/error-map.ts";
import { color } from "../lib/ui/color.ts";
import { SCHEMA_NAMES, SCHEMAS, type SchemaName } from "../schemas/index.ts";
import { commandFlags } from "./shared.ts";

export function createSchemaCommand(): Command {
	return new Command("schema")
		.description("Introspect command schemas for agents")
		.argument("<resource>", `Resource: ${SCHEMA_NAMES.join(", ")}`)
		.option("--format <format>", "json-schema or typescript", "json-schema")
		.action((resource: string, options, command) => {
			const flags = commandFlags(command);
			try {
				if (!SCHEMA_NAMES.includes(resource as SchemaName)) {
					throw appError("UNSUPPORTED", { resource, available: SCHEMA_NAMES });
				}
				if (options.format !== "json-schema") {
					throw appError("UNSUPPORTED", { format: options.format });
				}
				const result = {
					ok: true,
					entity: resource,
					format: "json-schema",
					schemaVersion: "0.1.0",
					schema: SCHEMAS[resource as SchemaName],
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

function renderSchema(result: Record<string, unknown>): void {
	process.stdout.write(`${color.bold("Schema")}\n`);
	process.stdout.write(`Entity: ${color.accent(String(result.entity))}\n`);
	process.stdout.write(`Format: ${String(result.format)}\n`);
	process.stdout.write(`${JSON.stringify(result.schema, null, 2)}\n`);
}
