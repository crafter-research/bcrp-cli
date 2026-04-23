export type TrustLevel = "read-only" | "mutation" | "destructive";

export function requireTrust(level: TrustLevel): void {
	if (level === "read-only") return;
	throw new Error("bcrp-cli v0.1.0 has no mutation commands");
}
