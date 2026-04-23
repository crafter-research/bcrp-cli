export function parseParams<T extends Record<string, unknown>>(
	raw: string | undefined,
): Partial<T> {
	if (!raw) return {};
	try {
		const parsed = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
		return parsed as Partial<T>;
	} catch {
		return {};
	}
}
