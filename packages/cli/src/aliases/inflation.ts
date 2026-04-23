export type InflationIndicator = "headline" | "core" | "expectations" | "cpi";

export const INFLATION_ALIASES: Record<InflationIndicator, { code: string; unit: string }> = {
	headline: {
		code: "PN01273PM",
		unit: "PERCENT_12M",
	},
	core: {
		code: "PN01277PM",
		unit: "PERCENT_12M",
	},
	expectations: {
		code: "PD12912AM",
		unit: "PERCENT_12M_EXPECTATION",
	},
	cpi: {
		code: "PN38705PM",
		unit: "INDEX_DEC_2021_100",
	},
};
