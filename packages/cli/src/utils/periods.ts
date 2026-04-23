const MONTHS: Record<string, string> = {
	ene: "01",
	feb: "02",
	mar: "03",
	abr: "04",
	may: "05",
	jun: "06",
	jul: "07",
	ago: "08",
	set: "09",
	sep: "09",
	oct: "10",
	nov: "11",
	dic: "12",
};

export function parsePeriodDate(period: string): string | null {
	const daily = /^(\d{1,2})\.([A-Za-zÁÉÍÓÚáéíóú]{3})\.(\d{2,4})$/.exec(period);
	if (daily) {
		const month = MONTHS[normalizeMonth(daily[2])];
		if (!month) return null;
		return `${normalizeYear(daily[3])}-${month}-${daily[1].padStart(2, "0")}`;
	}
	const monthly = /^([A-Za-zÁÉÍÓÚáéíóú]{3})\.(\d{2,4})$/.exec(period);
	if (monthly) {
		const month = MONTHS[normalizeMonth(monthly[1])];
		if (!month) return null;
		return `${normalizeYear(monthly[2])}-${month}`;
	}
	const annual = /^(\d{4})$/.exec(period);
	if (annual) return annual[1];
	return null;
}

export function todayIso(): string {
	return formatLimaDate(new Date());
}

export function daysAgoIso(days: number): string {
	const date = new Date();
	date.setUTCDate(date.getUTCDate() - days);
	return formatLimaDate(date);
}

export function monthsAgoPeriod(months: number): string {
	const date = new Date();
	date.setUTCMonth(date.getUTCMonth() - months);
	return `${date.getUTCFullYear()}-${date.getUTCMonth() + 1}`;
}

function normalizeMonth(value: string): string {
	return value
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.toLowerCase();
}

function normalizeYear(value: string): string {
	if (value.length === 4) return value;
	const num = Number(value);
	return String(num >= 70 ? 1900 + num : 2000 + num);
}

function formatLimaDate(date: Date): string {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone: "America/Lima",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).formatToParts(date);
	const year = parts.find((part) => part.type === "year")?.value;
	const month = parts.find((part) => part.type === "month")?.value;
	const day = parts.find((part) => part.type === "day")?.value;
	return `${year}-${month}-${day}`;
}
