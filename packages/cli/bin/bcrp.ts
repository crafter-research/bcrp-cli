#!/usr/bin/env bun
import { Command, CommanderError } from "commander";
import { getGlobalFlagDefs, parseGlobalFlags } from "../src/cli/foundation/global-flags.ts";
import { createDoctorCommand } from "../src/commands/doctor.ts";
import { createFxCommand } from "../src/commands/fx.ts";
import { createInflationCommand } from "../src/commands/inflation.ts";
import { createMetadataCommand } from "../src/commands/metadata.ts";
import { createSchemaCommand } from "../src/commands/schema.ts";
import { createSeriesCommand } from "../src/commands/series.ts";
import { addGlobalFlags } from "../src/commands/shared.ts";
import { createStatusCommand } from "../src/commands/status.ts";
import { printBanner } from "../src/lib/banner.ts";
import { mountHelp } from "../src/lib/ui/help.ts";

const VERSION = "0.1.0";

const program = new Command();

program
	.name("bcrp-cli")
	.description("Agent-first CLI for official BCRPData macroeconomic series")
	.version(VERSION);

for (const flag of getGlobalFlagDefs()) {
	program.option(flag.flag, flag.description);
}

program.hook("preAction", (thisCommand) => {
	const opts = thisCommand.opts();
	const flags = parseGlobalFlags(opts);
	opts.output = flags.output;
	opts.json = flags.json;
});

mountHelp(program, VERSION);

for (const command of [
	createStatusCommand(),
	createDoctorCommand(),
	createSchemaCommand(),
	createSeriesCommand(),
	createFxCommand(),
	createInflationCommand(),
	createMetadataCommand(),
]) {
	addInheritedFlags(command);
	program.addCommand(command);
}

program.exitOverride();
program.configureOutput({
	writeErr: (text) => {
		if (!wantsMachineError()) process.stderr.write(text);
	},
});

if (process.argv.length <= 2) {
	printBanner(VERSION);
	program.outputHelp();
} else {
	try {
		program.parse();
	} catch (error) {
		if (error instanceof CommanderError) {
			if (error.code === "commander.helpDisplayed" || error.code === "commander.version") {
				process.exitCode = error.exitCode;
				process.exit(error.exitCode);
			}
			const exitCode = error.code.startsWith("commander.") ? 2 : error.exitCode;
			const payload = {
				ok: false,
				error: {
					code: "VALIDATION_ERROR",
					message: normalizeCommanderMessage(error.message),
					hint: "Run bcrp-cli --help or bcrp-cli <command> --help.",
					details: {
						commanderCode: error.code,
					},
				},
			};
			if (wantsMachineError()) {
				process.stdout.write(`${JSON.stringify(payload)}\n`);
			} else {
				process.stderr.write(`${payload.error.message}\n`);
			}
			process.exitCode = exitCode;
		} else {
			throw error;
		}
	}
}

function addInheritedFlags(command: Command): void {
	addGlobalFlags(command);
	command.exitOverride();
	command.configureOutput({
		writeErr: (text) => {
			if (!wantsMachineError()) process.stderr.write(text);
		},
	});
	for (const child of command.commands) addInheritedFlags(child);
}

function wantsMachineError(): boolean {
	const outputIndex = process.argv.indexOf("--output");
	return (
		process.argv.includes("--json") ||
		process.argv.includes("--output=json") ||
		process.argv.includes("--output=ndjson") ||
		(outputIndex !== -1 &&
			(process.argv[outputIndex + 1] === "json" || process.argv[outputIndex + 1] === "ndjson")) ||
		!process.stdout.isTTY
	);
}

function normalizeCommanderMessage(message: string): string {
	return message.replace(/^error: /, "");
}
