import { appError } from "../cli/foundation/error-map.ts";
import type { FetchMeta } from "../types.ts";

const USER_AGENT = "@crafter/bcrp-cli/0.1.0 (+https://github.com/crafter-station/bcrp-cli)";

export type HttpResult<T> = {
	data: T;
	meta: FetchMeta;
};

export async function fetchJson<T>(url: string): Promise<HttpResult<T>> {
	const result = await fetchText(url);
	try {
		return {
			data: JSON.parse(result.data) as T,
			meta: result.meta,
		};
	} catch {
		throw appError("SOURCE_UNAVAILABLE", { url, reason: "Malformed JSON response" });
	}
}

export async function fetchText(url: string, init: RequestInit = {}): Promise<HttpResult<string>> {
	const started = Date.now();
	let retries = 0;
	let lastResponse: Response | null = null;
	for (let attempt = 0; attempt < 4; attempt++) {
		const response = await fetch(url, {
			...init,
			headers: {
				"User-Agent": USER_AGENT,
				Accept: "application/json,text/plain,*/*",
				...(init.headers ?? {}),
			},
		});
		lastResponse = response;
		if (response.ok) {
			return {
				data: await response.text(),
				meta: {
					durationMs: Date.now() - started,
					retries,
					status: response.status,
					headers: headersToObject(response.headers),
					url,
				},
			};
		}
		if (!shouldRetry(response.status) || attempt === 3) {
			throw response.status === 429
				? appError("RATE_LIMIT", { status: response.status, url })
				: appError("HTTP_ERROR", { status: response.status, url, body: await response.text() });
		}
		retries += 1;
		await wait(retryDelayMs(response, attempt));
	}
	throw appError("SOURCE_UNAVAILABLE", { url, status: lastResponse?.status ?? null });
}

export async function fetchBytes(url: string): Promise<HttpResult<ArrayBuffer>> {
	const started = Date.now();
	const response = await fetch(url, {
		headers: {
			"User-Agent": USER_AGENT,
			Accept: "text/csv,application/vnd.ms-excel,*/*",
		},
	});
	if (!response.ok) {
		throw response.status === 429
			? appError("RATE_LIMIT", { status: response.status, url })
			: appError("HTTP_ERROR", { status: response.status, url });
	}
	return {
		data: await response.arrayBuffer(),
		meta: {
			durationMs: Date.now() - started,
			retries: 0,
			status: response.status,
			headers: headersToObject(response.headers),
			url,
		},
	};
}

function shouldRetry(status: number): boolean {
	return status === 408 || status === 425 || status === 429 || status >= 500;
}

function retryDelayMs(response: Response, attempt: number): number {
	const retryAfter = response.headers.get("retry-after");
	if (retryAfter) {
		const seconds = Number(retryAfter);
		if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
	}
	return 750 * 2 ** attempt + Math.floor(Math.random() * 250);
}

function wait(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function headersToObject(headers: Headers): Record<string, string> {
	const output: Record<string, string> = {};
	for (const [key, value] of headers.entries()) {
		output[key] = value;
	}
	return output;
}
