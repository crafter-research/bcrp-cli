import pc from "picocolors";
import { detectMode, type EmitOptions, type OutputMode, shouldColor } from "../platform/detect.ts";

export { detectMode, type EmitOptions, type OutputMode as Mode, shouldColor };

export function emit<T>(
	value: T,
	opts: EmitOptions = {},
	humanRender?: (value: T) => void,
	ndjsonItems?: unknown[],
): void {
	const mode = detectMode(opts);

	if (mode === "ndjson") {
		const items = ndjsonItems ?? (Array.isArray(value) ? value : [value]);
		for (const item of items) {
			process.stdout.write(`${JSON.stringify(item)}\n`);
		}
		return;
	}

	if (mode === "json") {
		process.stdout.write(`${JSON.stringify(value)}\n`);
		return;
	}

	if (humanRender) {
		humanRender(value);
		return;
	}

	process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

export function note(message: string, opts: EmitOptions = {}): void {
	const mode = detectMode(opts);
	if (opts.quiet) return;
	if (mode === "json" || mode === "ndjson") {
		process.stderr.write(`${JSON.stringify({ type: "note", msg: message })}\n`);
		return;
	}
	const output = shouldColor() ? pc.dim(message) : message;
	process.stderr.write(`${output}\n`);
}

export function reportError(error: unknown, opts: EmitOptions = {}): void {
	const payload =
		error && typeof error === "object" && "toJSON" in error && typeof error.toJSON === "function"
			? error.toJSON()
			: {
					ok: false,
					error: {
						code: "UNKNOWN",
						message: error instanceof Error ? error.message : String(error),
					},
				};
	const mode = detectMode(opts);
	if (mode === "json" || mode === "ndjson") {
		process.stderr.write(`${JSON.stringify(payload)}\n`);
		return;
	}
	const message =
		error instanceof Error ? error.message : typeof error === "string" ? error : "Unexpected error";
	const prefix = shouldColor() ? pc.red("x") : "x";
	process.stderr.write(`${prefix} ${message}\n`);
}
