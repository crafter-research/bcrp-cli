import type {
	BcrpApiResponse,
	Frequency,
	Lang,
	MetadataRow,
	SeriesEnvelope,
	SeriesResultItem,
} from "../types.ts";
import { requestId } from "../utils/ids.ts";
import { parsePeriodDate } from "../utils/periods.ts";
import { fetchBytes, fetchJson } from "./http.ts";

export const BCRP_API_BASE = "https://estadisticas.bcrp.gob.pe/estadisticas/series/api";
export const BCRP_METADATA_URL = "https://estadisticas.bcrp.gob.pe/estadisticas/series/metadata";
export const BCRP_API_DOCS_URL = "https://estadisticas.bcrp.gob.pe/estadisticas/series/ayuda/api";

export type SeriesFetchInput = {
	codes: string[];
	from?: string | null;
	to?: string | null;
	lang: Lang;
	frequency?: Frequency | "auto";
	dryRun?: boolean;
};

export function buildSeriesUrl(input: SeriesFetchInput): string {
	const parts = [BCRP_API_BASE, input.codes.join("-"), "json"];
	if (input.from && input.to) {
		parts.push(input.from, input.to);
	} else if (input.from) {
		parts.push(input.from);
	}
	if (input.lang) {
		parts.push(input.lang);
	}
	return parts.map((part) => encodePathPart(part)).join("/");
}

export async function fetchSeries(input: SeriesFetchInput): Promise<SeriesEnvelope> {
	const started = Date.now();
	const url = buildSeriesUrl(input);
	if (input.dryRun) {
		return {
			ok: true,
			dryRun: true,
			status: "would-fetch",
			request: {
				codes: input.codes,
				from: input.from ?? null,
				to: input.to ?? null,
				lang: input.lang,
				url,
			},
			series: [],
			provenance: provenance("BCRPData", url, false),
			meta: { requestId: requestId(), durationMs: Date.now() - started, retries: 0 },
		};
	}
	const response = await fetchJson<BcrpApiResponse>(url);
	const series = normalizeSeries(input.codes, input.frequency ?? "auto", response.data);
	return {
		ok: true,
		dryRun: false,
		status: series.some((item) => item.observations.length > 0) ? "ok" : "empty",
		request: {
			codes: input.codes,
			from: input.from ?? null,
			to: input.to ?? null,
			lang: input.lang,
			url,
		},
		series,
		provenance: provenance("BCRPData", url, false),
		meta: {
			requestId: requestId(),
			durationMs: response.meta.durationMs,
			retries: response.meta.retries,
		},
	};
}

export async function fetchMetadata(): Promise<{
	rows: MetadataRow[];
	durationMs: number;
	headers: Record<string, string>;
}> {
	const response = await fetchBytes(BCRP_METADATA_URL);
	const text = new TextDecoder("iso-8859-1").decode(response.data);
	return {
		rows: parseMetadataCsv(text),
		durationMs: response.meta.durationMs,
		headers: response.meta.headers,
	};
}

export function normalizeFrequency(value: string): Frequency {
	const normalized = value
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.toLowerCase();
	if (normalized.includes("diaria")) return "daily";
	if (normalized.includes("mensual")) return "monthly";
	if (normalized.includes("trimestral")) return "quarterly";
	if (normalized.includes("anual")) return "annual";
	return "unknown";
}

export function provenance(source: string, sourceUrl: string | null, cached: boolean) {
	return {
		source,
		sourceUrl,
		official: true as const,
		fetchedAt: new Date().toISOString(),
		cached,
	};
}

function normalizeSeries(
	codes: string[],
	frequency: Frequency | "auto",
	response: BcrpApiResponse,
): SeriesResultItem[] {
	const apiSeries = response.config?.series ?? [];
	return codes.map((code, index) => {
		const observations =
			response.periods?.map((period) => {
				const rawValue = period.values[index] ?? null;
				const value = rawValue === null || rawValue === "n.d." ? null : Number(rawValue);
				return {
					period: period.name,
					date: parsePeriodDate(period.name),
					value: Number.isFinite(value) ? value : null,
					rawValue,
				};
			}) ?? [];
		return {
			code,
			name: apiSeries[index]?.name ?? response.config?.title ?? null,
			frequency: frequency === "auto" ? inferFrequency(observations[0]?.period) : frequency,
			unit: null,
			observations,
		};
	});
}

function inferFrequency(period: string | undefined): Frequency {
	if (!period) return "unknown";
	if (/^\d{1,2}\./.test(period)) return "daily";
	if (/^[A-Za-zÁÉÍÓÚáéíóú]{3}\./.test(period)) return "monthly";
	if (/^\d{4}$/.test(period)) return "annual";
	return "unknown";
}

function parseMetadataCsv(text: string): MetadataRow[] {
	const lines = text.split(/\r?\n/).filter(Boolean);
	return lines.slice(1).map((line) => {
		const cells = splitCsvLine(line);
		return {
			code: cells[0] ?? "",
			category: cells[1] ?? "",
			group: cells[2] ?? "",
			name: cells[3] ?? "",
			description: cells[4] ?? "",
			methodology: cells[5] ?? "",
			unit: cells[6] ?? "",
			scale: cells[7] ?? "",
			geography: cells[8] ?? "",
			source: cells[9] ?? "",
			frequency: normalizeFrequency(cells[10] ?? ""),
			createdAt: cells[11] ?? "",
			publicationGroup: cells[12] ?? "",
			publishingArea: cells[13] ?? "",
			updatedAt: cells[14] ?? "",
			startDate: cells[15] ?? "",
			endDate: cells[16] ?? "",
			memo: cells[17] ?? "",
		};
	});
}

function splitCsvLine(line: string): string[] {
	const cells: string[] = [];
	let current = "";
	let quoted = false;
	for (let index = 0; index < line.length; index++) {
		const char = line[index];
		if (char === '"') {
			if (quoted && line[index + 1] === '"') {
				current += '"';
				index += 1;
			} else {
				quoted = !quoted;
			}
		} else if (char === ";" && !quoted) {
			cells.push(current.trim());
			current = "";
		} else {
			current += char;
		}
	}
	cells.push(current.trim());
	return cells;
}

function encodePathPart(part: string): string {
	if (part.startsWith("https://")) return part.replace(/\/$/, "");
	return part
		.split("/")
		.map((segment) => encodeURIComponent(segment))
		.join("/");
}
