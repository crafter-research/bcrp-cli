export type FxKind = "interbank" | "nominal" | "close" | "average";
export type FxSide = "buy" | "sell" | "mid" | "auto";

export const FX_ALIASES: Record<string, { buy?: string; sell?: string }> = {
	interbank: {
		buy: "PD04637PD",
		sell: "PD04638PD",
	},
	nominal: {
		buy: "PD04637PD",
		sell: "PD04638PD",
	},
};

export function resolveFxCode(kind: FxKind, side: FxSide): string | null {
	const alias = FX_ALIASES[kind];
	if (!alias) return null;
	if (side === "sell") return alias.sell ?? null;
	if (side === "buy") return alias.buy ?? null;
	return alias.sell ?? alias.buy ?? null;
}
