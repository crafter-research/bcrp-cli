import { spinner } from "@clack/prompts";
import { Command } from "commander";
import { emit } from "../cli/agent/json-mode.ts";
import { emitNextSteps } from "../cli/agent/next-steps.ts";
import { parseParams } from "../cli/foundation/argv.ts";
import { mapError } from "../cli/foundation/error-map.ts";
import { fetchSeries } from "../lib/bcrp.ts";
import { alignRows } from "../lib/output.ts";
import { color } from "../lib/ui/color.ts";
import type { SeriesEnvelope } from "../types.ts";
import {
	assertDateRange,
	validateCodes,
	validateFrequency,
	validateLang,
} from "../validation/input.ts";
import { applyFields, commandFlags } from "./shared.ts";

type SeriesParams = {
	codes?: string[];
	from?: string;
	to?: string;
	latest?: boolean;
	frequency?: string;
	lang?: "esp" | "ing";
};

export function createSeriesCommand(): Command {
	const series = new Command("series").description("Consult official BCRPData series");
	series.addCommand(createSeriesGetCommand());
	return series;
}

function createSeriesGetCommand(): Command {
	return new Command("get")
		.description("Fetch one to ten BCRPData series")
		.argument("[codes...]", "Series codes, separated by spaces or BCRP hyphen path syntax")
		.option("--from <period>", "Start period")
		.option("--to <period>", "End period")
		.option("--latest", "Fetch latest available values")
		.option("--format <format>", "normalized, raw-json, raw-csv, raw-xml", "normalized")
		.option("--frequency <frequency>", "daily, monthly, quarterly, annual, auto", "auto")
		.addHelpText(
			"after",
			`
Examples:
  bcrp-cli series get PD04638PD --from 2026-04-01 --to 2026-04-22 --json
  bcrp-cli series get PD04637PD-PD04638PD --from 2026-04-01 --to 2026-04-22 --output ndjson
  bcrp-cli series get PN01288PM --from 2021-01 --to 2021-12 --dry-run --json
`,
		)
		.action(async (codes: string[], options, command) => {
			const flags = commandFlags(command);
			try {
				const params = parseParams<SeriesParams>(flags.params);
				const resolvedCodes = validateCodes(params.codes ?? codes);
				const from = params.latest || options.latest ? null : (params.from ?? options.from ?? null);
				const to = params.latest || options.latest ? null : (params.to ?? options.to ?? null);
				const frequency = validateFrequency(params.frequency ?? options.frequency) ?? "auto";
				const lang = validateLang(params.lang ?? flags.lang);
				assertDateRange(from, to);

				if (options.format !== "normalized") {
					throw mapError({
						code: "UNSUPPORTED",
						format: options.format,
					});
				}

				const spin = process.stdout.isTTY && !flags.json ? spinner() : null;
				spin?.start("Consultando BCRPData");
				const result = await fetchSeries({
					codes: resolvedCodes,
					from,
					to,
					lang,
					frequency,
					dryRun: flags.dryRun,
				});
				spin?.stop("Consulta completada");
				const payload = applyFields(result, flags.fields);
				emit(payload, flags, renderSeries, flattenObservations(result));
				emitNextSteps(
					[
						{
							command: `bcrp-cli schema series --json`,
							description: "inspect the response contract",
							optional: true,
						},
						{
							command: `bcrp-cli metadata search ${resolvedCodes[0]} --json`,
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

function renderSeries(result: SeriesEnvelope | Partial<SeriesEnvelope>): void {
	if (!("series" in result) || !result.series) {
		process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
		return;
	}
	process.stdout.write(`${color.bold("BCRPData series")}\n`);
	process.stdout.write(`Status: ${color.success(String(result.status))}\n`);
	if ("request" in result && result.request) {
		process.stdout.write(`URL: ${color.dim(result.request.url)}\n`);
	}
	for (const item of result.series) {
		process.stdout.write(`\n${color.accent(item.code)} ${item.name ?? ""}\n`);
		if (item.observations.length === 0) {
			process.stdout.write(`  ${color.warn("No observations returned")}\n`);
			continue;
		}
		const rows = alignRows([
			["Period", "Date", "Value"],
			...item.observations.map((obs) => [
				obs.period,
				obs.date ?? "",
				obs.value === null ? "" : color.info(String(obs.value)),
			]),
		]);
		for (const row of rows) process.stdout.write(`  ${row}\n`);
	}
	process.stdout.write(`\n${color.dim("Source: BCRPData, Banco Central de Reserva del Peru")}\n`);
}

function flattenObservations(result: SeriesEnvelope): unknown[] {
	return result.series.flatMap((item) =>
		item.observations.map((obs) => ({
			code: item.code,
			period: obs.period,
			date: obs.date,
			value: obs.value,
			source: "BCRPData",
		})),
	);
}
