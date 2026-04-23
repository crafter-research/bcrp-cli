import type { Command } from "commander";
import { getGlobalFlagDefs, parseGlobalFlags } from "../cli/foundation/global-flags.ts";

export function addGlobalFlags(command: Command): Command {
	for (const flag of getGlobalFlagDefs()) {
		command.option(flag.flag, flag.description);
	}
	return command;
}

export function commandFlags(command: Command) {
	return parseGlobalFlags(command.optsWithGlobals());
}

export function rootFlags(command: Command) {
	return parseGlobalFlags(command.opts());
}

export function applyFields<T>(value: T, fields: string[] | undefined): T | Partial<T> {
	if (!fields?.length || !value || typeof value !== "object" || Array.isArray(value)) return value;
	const output: Record<string, unknown> = {};
	for (const field of fields) {
		if (field in value) output[field] = (value as Record<string, unknown>)[field];
	}
	return output as Partial<T>;
}
