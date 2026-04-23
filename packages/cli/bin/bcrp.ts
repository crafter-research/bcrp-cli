#!/usr/bin/env bun
import { Command } from "commander";
import { getGlobalFlagDefs, parseGlobalFlags } from "../src/cli/foundation/global-flags.ts";
import { createDoctorCommand } from "../src/commands/doctor.ts";
import { createFxCommand } from "../src/commands/fx.ts";
import { createInflationCommand } from "../src/commands/inflation.ts";
import { createMetadataCommand } from "../src/commands/metadata.ts";
import { createSchemaCommand } from "../src/commands/schema.ts";
import { createSeriesCommand } from "../src/commands/series.ts";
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

program.addCommand(createStatusCommand());
program.addCommand(createDoctorCommand());
program.addCommand(createSchemaCommand());
program.addCommand(createSeriesCommand());
program.addCommand(createFxCommand());
program.addCommand(createInflationCommand());
program.addCommand(createMetadataCommand());

if (process.argv.length <= 2) {
	printBanner(VERSION);
	program.outputHelp();
} else {
	program.parse();
}
