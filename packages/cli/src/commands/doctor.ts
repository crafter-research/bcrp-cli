import { Command } from "commander";
import { createStatusAction } from "./status.ts";

export function createDoctorCommand(): Command {
	return new Command("doctor")
		.description("Check runtime and BCRPData availability")
		.option("--check <check>", "network, metadata, aliases, all", "all")
		.action(createStatusAction);
}
