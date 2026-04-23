import { spinner } from "@clack/prompts";
import { Command } from "commander";
import { type FxKind, type FxSide, resolveFxCode } from "../aliases/fx.ts";
import { emit } from "../cli/agent/json-mode.ts";
import { emitNextSteps } from "../cli/agent/next-steps.ts";
import { parseParams } from "../cli/foundation/argv.ts";
import { appError, mapError } from "../cli/foundation/error-map.ts";
import { buildSeriesUrl, fetchSeries, provenance } from "../lib/bcrp.ts";
import { color } from "../lib/ui/color.ts";
import { daysAgoIso, todayIso } from "../utils/periods.ts";
import { assertDateRange, validateLang } from "../validation/input.ts";
import { commandFlags } from "./shared.ts";

type FxParams = {
	kind?: FxKind;
	side?: FxSide;
	latest?: boolean;
	from?: string;
	to?: string;
	lang?: "esp" | "ing";
};

export function createFxCommand(): Command {
	const command = new Command("fx").description("Exchange-rate shortcuts over official BCRPData");
	command.addCommand(createUsdCommand());
	return command;
}

function createUsdCommand(): Command {
	return new Command("usd")
		.description("Fetch USD/PEN exchange-rate indicators")
		.option("--latest", "Fetch latest available value", true)
		.option("--from <period>", "Start period")
		.option("--to <period>", "End period")
		.option("--kind <kind>", "interbank, nominal, close, average", "interbank")
		.option("--side <side>", "buy, sell, mid, auto", "auto")
		.addHelpText(
			"after",
			`
Examples:
  bcrp-cli fx usd --side sell --latest --json
  bcrp-cli fx usd --side buy --from 2026-04-01 --to 2026-04-22 --output table
  bcrp-cli fx usd --side sell --latest --dry-run --json
`,
		)
		.action(async (options, command) => {
			const flags = commandFlags(command);
			try {
				const params = parseParams<FxParams>(flags.params);
				const kind = validateKind(params.kind ?? options.kind);
				const side = validateSide(params.side ?? options.side);
				const lang = validateLang(params.lang ?? flags.lang);
				const code = resolveFxCode(kind, side);
				if (!code) throw appError("UNSUPPORTED", { kind, side });
				const from =
					params.from ??
					options.from ??
					((params.latest ?? options.latest) ? daysAgoIso(45) : null);
				const to =
					params.to ?? options.to ?? ((params.latest ?? options.latest) ? todayIso() : null);
				assertDateRange(from, to);

				if (flags.dryRun) {
					const url = buildSeriesUrl({ codes: [code], from, to, lang });
					const result = {
						ok: true,
						dryRun: true,
						status: "would-fetch",
						pair: "USD/PEN",
						kind,
						side,
						seriesCode: code,
						latest: null,
						history: [],
						provenance: provenance("BCRPData", url, false),
					};
					emit(result, flags, renderFx);
					return;
				}

				const spin = process.stdout.isTTY && !flags.json ? spinner() : null;
				spin?.start("Consultando tipo de cambio BCRPData");
				const series = await fetchSeries({ codes: [code], from, to, lang, frequency: "daily" });
				spin?.stop("Consulta completada");
				const observations = series.series[0]?.observations ?? [];
				const latest = observations.at(-1) ?? null;
				const result = {
					ok: true,
					dryRun: false,
					status: series.status,
					pair: "USD/PEN",
					kind,
					side,
					seriesCode: code,
					latest: latest
						? {
								period: latest.period,
								date: latest.date,
								value: latest.value,
								unit: "PEN_PER_USD",
							}
						: null,
					history: observations.map((obs) => ({
						period: obs.period,
						date: obs.date,
						value: obs.value,
					})),
					provenance: series.provenance,
				};
				emit(result, flags, renderFx, result.history);
				emitNextSteps(
					[
						{
							command: `bcrp-cli series get ${code} --from ${from} --to ${to} --json`,
							description: "fetch raw official series",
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

function renderFx(result: Record<string, unknown>): void {
	process.stdout.write(`${color.bold("USD/PEN")}\n`);
	process.stdout.write(`Series: ${color.accent(String(result.seriesCode))}\n`);
	const latest = result.latest as {
		date: string | null;
		value: number | null;
		period: string;
	} | null;
	if (latest) {
		process.stdout.write(
			`Latest: ${color.info(String(latest.value))} (${latest.date ?? latest.period})\n`,
		);
	} else {
		process.stdout.write(`${color.warn("No observations returned")}\n`);
	}
	process.stdout.write(`${color.dim("Source: BCRPData, Banco Central de Reserva del Peru")}\n`);
}

function validateKind(value: unknown): FxKind {
	if (value === "interbank" || value === "nominal" || value === "close" || value === "average") {
		return value;
	}
	throw appError("VALIDATION_ERROR", { field: "kind", value });
}

function validateSide(value: unknown): FxSide {
	if (value === "buy" || value === "sell" || value === "mid" || value === "auto") return value;
	throw appError("VALIDATION_ERROR", { field: "side", value });
}
