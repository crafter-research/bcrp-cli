export function requestId(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(10));
	return `bcrp_${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}
