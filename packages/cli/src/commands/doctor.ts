import { Command } from "commander";
import { emit } from "../cli/agent/json-mode.ts";
import { appError, mapError } from "../cli/foundation/error-map.ts";
import { commandFlags } from "./shared.ts";
import { createStatusAction } from "./status.ts";

export function createDoctorCommand(): Command {
	return new Command("doctor")
		.description("Check runtime and BCRPData availability")
		.option("--check <check>", "network, metadata, aliases, all", "all")
		.action(async (options, command) => {
			const flags = commandFlags(command);
			try {
				validateCheck(options.check);
				await createStatusAction(options, command);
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

function validateCheck(value: unknown): void {
	if (value === "network" || value === "metadata" || value === "aliases" || value === "all") return;
	throw appError("VALIDATION_ERROR", { field: "check", value });
}
