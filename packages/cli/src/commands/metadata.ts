import { spinner } from "@clack/prompts";
import { Command } from "commander";
import { emit } from "../cli/agent/json-mode.ts";
import { emitNextSteps } from "../cli/agent/next-steps.ts";
import { parseParams } from "../cli/foundation/argv.ts";
import { mapError } from "../cli/foundation/error-map.ts";
import { BCRP_METADATA_URL, fetchMetadata, provenance } from "../lib/bcrp.ts";
import { alignRows } from "../lib/output.ts";
import { color } from "../lib/ui/color.ts";
import type { Frequency, MetadataRow } from "../types.ts";
import { requestId } from "../utils/ids.ts";
import { validateFrequency, validateLimit } from "../validation/input.ts";
import { commandFlags } from "./shared.ts";

type MetadataParams = {
	query?: string;
	frequency?: Frequency;
	category?: string;
	limit?: number;
};

export function createMetadataCommand(): Command {
	const command = new Command("metadata").description("Search official BCRPData metadata");
	command.addCommand(createSearchCommand());
	return command;
}

function createSearchCommand(): Command {
	return new Command("search")
		.description("Search BCRP series codes and metadata")
		.argument("[query]", "Search query")
		.option("--frequency <frequency>", "daily, monthly, quarterly, annual")
		.option("--category <name>", "Category filter")
		.option("--limit <n>", "Maximum rows", "20")
		.option("--refresh", "Download fresh metadata")
		.addHelpText(
			"after",
			`
Examples:
  bcrp-cli metadata search inflacion --frequency monthly --limit 5 --json
  bcrp-cli metadata search PD04638PD --limit 2 --output table
  bcrp-cli metadata search tipo cambio --category "Tipo de cambio" --dry-run --json
`,
		)
		.action(async (query: string | undefined, options, command) => {
			const flags = commandFlags(command);
			try {
				const params = parseParams<MetadataParams>(flags.params);
				const resolvedQuery = params.query ?? query ?? "";
				const frequency = validateFrequency(params.frequency ?? options.frequency);
				const category = params.category ?? options.category;
				const limit = validateLimit(params.limit ?? options.limit, 20);
				if (flags.dryRun) {
					const result = {
						ok: true,
						dryRun: true,
						status: "would-fetch",
						query: resolvedQuery,
						count: 0,
						results: [],
						provenance: provenance("BCRPData metadata CSV", BCRP_METADATA_URL, false),
						meta: {
							requestId: requestId(),
							durationMs: 0,
						},
					};
					emit(result, flags, renderMetadata);
					return;
				}

				const spin = process.stdout.isTTY && !flags.json ? spinner() : null;
				spin?.start("Descargando metadatos BCRPData");
				const metadata = await fetchMetadata();
				spin?.stop("Metadatos descargados");
				const results = searchRows(metadata.rows, resolvedQuery, frequency, category).slice(
					0,
					limit,
				);
				const result = {
					ok: true,
					dryRun: false,
					status: "ok",
					query: resolvedQuery,
					count: results.length,
					results,
					provenance: provenance("BCRPData metadata CSV", BCRP_METADATA_URL, false),
					meta: {
						requestId: requestId(),
						durationMs: metadata.durationMs,
					},
				};
				emit(result, flags, renderMetadata, results);
				emitNextSteps(
					results[0]
						? [
								{
									command: `bcrp-cli series get ${results[0].code} --json`,
									description: "fetch the first matched series",
									optional: true,
								},
							]
						: [],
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

function searchRows(
	rows: MetadataRow[],
	query: string,
	frequency: Frequency | "auto" | undefined,
	category: string | undefined,
): MetadataRow[] {
	const terms = normalize(query).split(/\s+/).filter(Boolean);
	return rows.filter((row) => {
		if (frequency && frequency !== "auto" && row.frequency !== frequency) return false;
		if (category && !normalize(row.category).includes(normalize(category))) return false;
		if (terms.length === 0) return true;
		const haystack = normalize(
			[
				row.code,
				row.category,
				row.group,
				row.name,
				row.description,
				row.source,
				row.publicationGroup,
				row.publishingArea,
			].join(" "),
		);
		return terms.every((term) => haystack.includes(term));
	});
}

function renderMetadata(result: Record<string, unknown>): void {
	process.stdout.write(`${color.bold("BCRPData metadata")}\n`);
	process.stdout.write(`Matches: ${color.info(String(result.count ?? 0))}\n\n`);
	const rows = (result.results as MetadataRow[] | undefined) ?? [];
	if (rows.length === 0) {
		process.stdout.write(`${color.warn("No metadata rows matched")}\n`);
		return;
	}
	const table = alignRows([
		["Code", "Frequency", "Category", "Name"],
		...rows.map((row) => [color.accent(row.code), row.frequency, row.category, row.name]),
	]);
	for (const row of table) process.stdout.write(`${row}\n`);
	process.stdout.write(`\n${color.dim("Source: BCRPData metadata CSV")}\n`);
}

function normalize(value: string): string {
	return value
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.toLowerCase();
}
