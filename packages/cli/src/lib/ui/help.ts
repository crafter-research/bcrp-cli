import type { Command } from "commander";
import { printBanner } from "../banner.ts";
import { color } from "./color.ts";

type Example = {
	comment: string;
	command: string;
};

const EXAMPLES: Example[] = [
	{
		comment: "Consult one official macro series",
		command: "bcrp-cli series get PN01273PM --from 2026-1 --to 2026-3 --json",
	},
	{
		comment: "Fetch latest interbank USD/PEN sell rate",
		command: "bcrp-cli fx usd --side sell --latest --json",
	},
	{
		comment: "Get latest 12 month headline inflation",
		command: "bcrp-cli inflation latest --indicator headline --json",
	},
	{
		comment: "Search official BCRPData metadata",
		command: "bcrp-cli metadata search inflacion --frequency monthly --limit 5",
	},
	{
		comment: "Inspect agent contract",
		command: "bcrp-cli schema series --json",
	},
];

export function mountHelp(program: Command, version: string): void {
	program.configureHelp({
		sortSubcommands: true,
		subcommandTerm: (cmd) =>
			cmd.name() + (cmd.aliases().length ? ` (${cmd.aliases().join(", ")})` : ""),
		formatHelp: (cmd, helper) => {
			const name = helper.commandUsage(cmd);
			const desc = cmd.description();
			const lines: string[] = [];

			if (cmd === program) {
				if (process.stdout.isTTY && !process.env.NO_COLOR) {
					printBanner(version);
				}
			}

			lines.push(color.bold("USAGE"));
			lines.push(`  ${color.accent(name)}`);

			if (desc) {
				lines.push("");
				lines.push(color.bold("DESCRIPTION"));
				lines.push(`  ${desc}`);
			}

			const commands = helper.visibleCommands(cmd);
			if (commands.length) {
				const termWidth = commands.reduce(
					(max, sub) => Math.max(max, helper.subcommandTerm(sub).length),
					0,
				);
				lines.push("");
				lines.push(color.bold("COMMANDS"));
				for (const sub of commands) {
					const term = helper.subcommandTerm(sub).padEnd(termWidth);
					lines.push(`  ${color.accent(term)}  ${color.muted(sub.description() || "")}`);
				}
			}

			const options = helper.visibleOptions(cmd);
			if (options.length) {
				const termWidth = options.reduce(
					(max, option) => Math.max(max, helper.optionTerm(option).length),
					0,
				);
				lines.push("");
				lines.push(color.bold("OPTIONS"));
				for (const option of options) {
					const term = helper.optionTerm(option).padEnd(termWidth);
					lines.push(`  ${color.info(term)}  ${color.muted(helper.optionDescription(option))}`);
				}
			}

			if (cmd === program) {
				lines.push("");
				lines.push(color.bold("EXAMPLES"));
				for (const example of EXAMPLES) {
					lines.push(`  ${color.muted("#")} ${color.dim(example.comment)}`);
					lines.push(`  ${color.accent(example.command)}`);
					lines.push("");
				}
				lines.push(color.dim("Docs: README.md and packages/cli/CONTEXT.md"));
			}

			return `${lines.join("\n")}\n`;
		},
	});
}
