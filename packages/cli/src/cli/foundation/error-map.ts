export type ErrorEntry = {
	name: string;
	human: string;
	hint?: string;
	exitCode?: number;
};

export type ErrorMap = Record<string, ErrorEntry>;

export class AppError extends Error {
	code: string;
	human: string;
	hint?: string;
	exitCode: number;
	details?: unknown;

	constructor(code: string, entry: ErrorEntry, details?: unknown) {
		super(entry.human);
		this.name = entry.name;
		this.code = code;
		this.human = entry.human;
		this.hint = entry.hint;
		this.exitCode = entry.exitCode ?? 1;
		this.details = details;
	}

	toJSON() {
		return {
			ok: false,
			error: {
				code: this.code,
				message: this.human,
				hint: this.hint,
				details: this.details,
			},
		};
	}
}

export const BCRP_ERRORS: ErrorMap = {
	VALIDATION_ERROR: {
		name: "ValidationError",
		human: "The command input is invalid.",
		hint: "Run schema for the command contract and retry with valid inputs.",
		exitCode: 2,
	},
	RATE_LIMIT: {
		name: "RateLimit",
		human: "BCRPData rate limited the request.",
		hint: "Wait and retry. The CLI respects Retry-After when present.",
		exitCode: 4,
	},
	SOURCE_UNAVAILABLE: {
		name: "SourceUnavailable",
		human: "BCRPData is unavailable or returned an unexpected response.",
		hint: "Retry later or run bcrp-cli status --json.",
		exitCode: 5,
	},
	UNSUPPORTED: {
		name: "Unsupported",
		human: "The requested operation is not supported.",
		exitCode: 6,
	},
	HTTP_ERROR: {
		name: "HttpError",
		human: "The upstream HTTP request failed.",
		exitCode: 1,
	},
};

export function appError(code: keyof typeof BCRP_ERRORS, details?: unknown): AppError {
	return new AppError(code, BCRP_ERRORS[code], details);
}

export function mapError(error: unknown): AppError {
	if (error instanceof AppError) return error;
	if (error && typeof error === "object" && "status" in error) {
		const status = Number((error as { status: unknown }).status);
		if (status === 429) return appError("RATE_LIMIT", error);
		if (status >= 500) return appError("SOURCE_UNAVAILABLE", error);
		return appError("HTTP_ERROR", error);
	}
	return new AppError("UNKNOWN", {
		name: "UnknownError",
		human: error instanceof Error ? error.message : String(error),
		exitCode: 1,
	});
}
