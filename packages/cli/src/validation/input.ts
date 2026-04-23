import { appError } from "../cli/foundation/error-map.ts";
import type { Frequency, Lang } from "../types.ts";

const CODE_RE = /^[A-Z]{2}[0-9A-Z]{5,12}$/;

export function validateCodes(codes: string[]): string[] {
	const normalized = codes
		.flatMap((code) => code.split("-"))
		.map((code) => code.trim().toUpperCase());
	if (normalized.length < 1) {
		throw appError("VALIDATION_ERROR", { field: "codes", reason: "At least one code is required" });
	}
	if (normalized.length > 10) {
		throw appError("VALIDATION_ERROR", {
			field: "codes",
			reason: "BCRP API accepts at most 10 series per request",
			maxSeries: 10,
			received: normalized.length,
		});
	}
	for (const code of normalized) {
		if (!CODE_RE.test(code)) {
			throw appError("VALIDATION_ERROR", { field: "code", value: code, pattern: CODE_RE.source });
		}
	}
	return normalized;
}

export function validateLang(value: unknown): Lang {
	return value === "ing" ? "ing" : "esp";
}

export function validateFrequency(value: unknown): Frequency | "auto" | undefined {
	if (
		value === "daily" ||
		value === "monthly" ||
		value === "quarterly" ||
		value === "annual" ||
		value === "auto"
	) {
		return value;
	}
	if (value === undefined) return undefined;
	throw appError("VALIDATION_ERROR", { field: "frequency", value });
}

export function validateLimit(value: unknown, fallback: number): number {
	const limit = value === undefined ? fallback : Number(value);
	if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
		throw appError("VALIDATION_ERROR", { field: "limit", value, min: 1, max: 100 });
	}
	return limit;
}

export function assertDateRange(from: string | null, to: string | null): void {
	if (!from || !to) return;
	const left = comparablePeriod(from);
	const right = comparablePeriod(to);
	if (left && right && left > right) {
		throw appError("VALIDATION_ERROR", { field: "dateRange", from, to });
	}
}

function comparablePeriod(value: string): string | null {
	const ymd = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
	if (ymd) return `${ymd[1]}-${ymd[2].padStart(2, "0")}-${ymd[3].padStart(2, "0")}`;
	const ym = /^(\d{4})-(\d{1,2})$/.exec(value);
	if (ym) return `${ym[1]}-${ym[2].padStart(2, "0")}`;
	const y = /^(\d{4})$/.exec(value);
	if (y) return y[1];
	return null;
}
