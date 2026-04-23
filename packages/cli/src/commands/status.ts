import { Command } from "commander";
import { emit } from "../cli/agent/json-mode.ts";
import { emitNextSteps } from "../cli/agent/next-steps.ts";
import { mapError } from "../cli/foundation/error-map.ts";
import { BCRP_API_DOCS_URL, BCRP_METADATA_URL } from "../lib/bcrp.ts";
import { fetchText } from "../lib/http.ts";
import { color } from "../lib/ui/color.ts";
import { requestId } from "../utils/ids.ts";
import { commandFlags } from "./shared.ts";

export function createStatusCommand(): Command {
	return new Command("status")
		.alias("whoami")
		.description("Check BCRPData connectivity and no-auth identity")
		.action(createStatusAction);
}

export async function createStatusAction(_options: unknown, command: Command): Promise<void> {
	const flags = commandFlags(command);
	const started = Date.now();
	try {
		const checks = [
			{
				name: "auth",
				ok: true,
				detail: "public-no-auth",
			},
		];
		let headers: Record<string, string> = {};
		if (!flags.dryRun) {
			const response = await fetchText(BCRP_API_DOCS_URL);
			headers = response.meta.headers;
			checks.push({
				name: "bcrpdata-api-docs",
				ok: response.meta.status === 200,
				detail: `HTTP ${response.meta.status}`,
			});
			checks.push({
				name: "metadata-url",
				ok: true,
				detail: BCRP_METADATA_URL,
			});
		} else {
			checks.push({
				name: "bcrpdata-api-docs",
				ok: true,
				detail: "dry-run",
			});
		}
		const result = {
			ok: checks.every((check) => check.ok),
			status: checks.every((check) => check.ok) ? "ok" : "degraded",
			auth: "public-no-auth",
			checks,
			rateLimitHeaders: Object.fromEntries(
				Object.entries(headers).filter(([key]) => key.toLowerCase().includes("rate")),
			),
			cacheHeaders: {
				"cache-control": headers["cache-control"] ?? null,
				pragma: headers.pragma ?? null,
				expires: headers.expires ?? null,
			},
			meta: {
				requestId: requestId(),
				durationMs: Date.now() - started,
				checkedAt: new Date().toISOString(),
			},
		};
		emit(result, flags, renderStatus);
		emitNextSteps(
			[
				{
					command: "bcrp-cli series get PD04638PD --from 2026-04-01 --json",
					description: "test a live series request",
					optional: true,
				},
			],
			flags,
		);
	} catch (error) {
		const mapped = mapError(error);
		emit(mapped.toJSON(), { ...flags, output: flags.output === "auto" ? "json" : flags.output });
		process.exitCode = mapped.exitCode;
	}
}

function renderStatus(result: Record<string, unknown>): void {
	process.stdout.write(`${color.bold("BCRPData status")}\n`);
	process.stdout.write(`Auth: ${color.accent(String(result.auth))}\n`);
	process.stdout.write(
		`Status: ${result.ok ? color.success("ok") : color.warn(String(result.status))}\n`,
	);
	const checks =
		(result.checks as Array<{ name: string; ok: boolean; detail: string }> | undefined) ?? [];
	for (const check of checks) {
		process.stdout.write(
			`  ${check.ok ? color.success("ok") : color.warn("warn")} ${check.name}: ${check.detail}\n`,
		);
	}
	process.stdout.write(
		`${color.dim("Unofficial adapter. Source public data to BCRPData. No financial advice.")}\n`,
	);
}
