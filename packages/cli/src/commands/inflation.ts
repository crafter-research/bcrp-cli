import { spinner } from "@clack/prompts";
import { Command } from "commander";
import { INFLATION_ALIASES, type InflationIndicator } from "../aliases/inflation.ts";
import { emit } from "../cli/agent/json-mode.ts";
import { emitNextSteps } from "../cli/agent/next-steps.ts";
import { parseParams } from "../cli/foundation/argv.ts";
import { appError, mapError } from "../cli/foundation/error-map.ts";
import { fetchSeries } from "../lib/bcrp.ts";
import { color } from "../lib/ui/color.ts";
import { monthsAgoPeriod } from "../utils/periods.ts";
import { assertDateRange, validateLang } from "../validation/input.ts";
import { commandFlags } from "./shared.ts";

type InflationParams = {
	indicator?: InflationIndicator;
	from?: string;
	to?: string;
	lang?: "esp" | "ing";
};

export function createInflationCommand(): Command {
	const command = new Command("inflation").description("Inflation and CPI shortcuts over BCRPData");
	command.addCommand(createLatestCommand());
	return command;
}

function createLatestCommand(): Command {
	return new Command("latest")
		.description("Fetch latest inflation or CPI indicator")
		.option("--indicator <indicator>", "headline, core, expectations, cpi", "headline")
		.option("--from <period>", "Start period")
		.option("--to <period>", "End period")
		.addHelpText(
			"after",
			`
Examples:
  bcrp-cli inflation latest --indicator headline --json
  bcrp-cli inflation latest --indicator cpi --from 2024-10 --output table
  bcrp-cli inflation latest --indicator expectations --dry-run --json
`,
		)
		.action(async (options, command) => {
			const flags = commandFlags(command);
			try {
				const params = parseParams<InflationParams>(flags.params);
				const indicator = validateIndicator(params.indicator ?? options.indicator);
				const alias = INFLATION_ALIASES[indicator];
				const from = params.from ?? options.from ?? monthsAgoPeriod(18);
				const to = params.to ?? options.to ?? null;
				const lang = validateLang(params.lang ?? flags.lang);
				assertDateRange(from, to);

				const spin = process.stdout.isTTY && !flags.json ? spinner() : null;
				spin?.start("Consultando inflación BCRPData");
				const series = await fetchSeries({
					codes: [alias.code],
					from,
					to,
					lang,
					frequency: "monthly",
					dryRun: flags.dryRun,
				});
				spin?.stop("Consulta completada");
				const latest = series.series[0]?.observations.at(-1) ?? null;
				const result = {
					ok: true,
					dryRun: flags.dryRun,
					status: series.status,
					indicator,
					seriesCode: alias.code,
					latest:
						latest && !flags.dryRun
							? {
									period: latest.period,
									date: latest.date,
									value: latest.value,
									unit: alias.unit,
								}
							: null,
					provenance: series.provenance,
				};
				emit(result, flags, renderInflation);
				emitNextSteps(
					[
						{
							command: `bcrp-cli metadata search ${alias.code} --json`,
							description: "inspect official metadata",
							optional: true,
						},
					],
					flags,
				);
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

function renderInflation(result: Record<string, unknown>): void {
	process.stdout.write(`${color.bold("Inflation")}\n`);
	process.stdout.write(`Indicator: ${color.accent(String(result.indicator))}\n`);
	process.stdout.write(`Series: ${color.accent(String(result.seriesCode))}\n`);
	const latest = result.latest as {
		date: string | null;
		value: number | null;
		unit: string;
		period: string;
	} | null;
	if (latest) {
		process.stdout.write(
			`Latest: ${color.info(String(latest.value))} ${latest.unit} (${latest.date ?? latest.period})\n`,
		);
	} else {
		process.stdout.write(`${color.warn("No observations returned")}\n`);
	}
	process.stdout.write(`${color.dim("Source: BCRPData, Banco Central de Reserva del Peru")}\n`);
}

function validateIndicator(value: unknown): InflationIndicator {
	if (value === "headline" || value === "core" || value === "expectations" || value === "cpi") {
		return value;
	}
	throw appError("VALIDATION_ERROR", { field: "indicator", value });
}
