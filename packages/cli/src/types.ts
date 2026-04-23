export type Lang = "esp" | "ing";
export type Frequency = "daily" | "monthly" | "quarterly" | "annual" | "unknown";

export type BcrpApiResponse = {
	config?: {
		title?: string;
		series?: Array<{
			name?: string;
			dec?: string;
		}>;
	};
	periods?: Array<{
		name: string;
		values: string[];
	}>;
};

export type Observation = {
	period: string;
	date: string | null;
	value: number | null;
	rawValue: string | null;
};

export type SeriesResultItem = {
	code: string;
	name: string | null;
	frequency: Frequency;
	unit: string | null;
	observations: Observation[];
};

export type SeriesEnvelope = {
	ok: boolean;
	dryRun: boolean;
	status: "ok" | "empty" | "invalid" | "would-fetch" | "source_unavailable";
	request: {
		codes: string[];
		from: string | null;
		to: string | null;
		lang: Lang;
		url: string;
	};
	series: SeriesResultItem[];
	provenance: Provenance;
	meta: Meta;
};

export type Provenance = {
	source: string;
	sourceUrl: string | null;
	official: true;
	fetchedAt: string;
	cached: boolean;
};

export type Meta = {
	requestId: string;
	durationMs: number;
	retries: number;
};

export type MetadataRow = {
	code: string;
	category: string;
	group: string;
	name: string;
	description: string;
	methodology: string;
	unit: string;
	scale: string;
	geography: string;
	source: string;
	frequency: Frequency;
	createdAt: string;
	publicationGroup: string;
	publishingArea: string;
	updatedAt: string;
	startDate: string;
	endDate: string;
	memo: string;
};

export type FetchMeta = {
	durationMs: number;
	retries: number;
	status: number;
	headers: Record<string, string>;
	url: string;
};
