export function parseHex(hex: string): [number, number, number] | null {
	const match = /^#?([0-9a-fA-F]{6})$/.exec(hex);
	if (!match?.[1]) return null;
	const raw = match[1];
	return [
		Number.parseInt(raw.slice(0, 2), 16),
		Number.parseInt(raw.slice(2, 4), 16),
		Number.parseInt(raw.slice(4, 6), 16),
	];
}

export function shouldColor(): boolean {
	if (process.env.NO_COLOR) return false;
	if (process.env.FORCE_COLOR) return true;
	return Boolean(process.stdout.isTTY);
}

export function rgbLine(line: string, [r, g, b]: [number, number, number]): string {
	if (!shouldColor()) return line;
	return `\x1b[38;2;${r};${g};${b}m${line}\x1b[0m`;
}

export function gradientV(from: string, to: string): (block: string) => string {
	return (block: string) => {
		const a = parseHex(from);
		const b = parseHex(to);
		if (!shouldColor() || !a || !b) return block;
		const lines = block.split("\n");
		const size = lines.length;
		return lines
			.map((line, index) => {
				const t = size === 1 ? 0 : index / (size - 1);
				return rgbLine(line, [
					Math.round(a[0] + (b[0] - a[0]) * t),
					Math.round(a[1] + (b[1] - a[1]) * t),
					Math.round(a[2] + (b[2] - a[2]) * t),
				]);
			})
			.join("\n");
	};
}

export function alignRows(rows: string[][]): string[] {
	const widths = rows.reduce<number[]>((acc, row) => {
		for (const [index, value] of row.entries()) {
			acc[index] = Math.max(acc[index] ?? 0, stripAnsi(value).length);
		}
		return acc;
	}, []);
	return rows.map((row) =>
		row
			.map((value, index) => {
				const pad = (widths[index] ?? 0) - stripAnsi(value).length;
				return `${value}${" ".repeat(pad)}`;
			})
			.join("  "),
	);
}

function stripAnsi(value: string): string {
	return value.replace(new RegExp(`${String.fromCharCode(27)}\\[[0-?]*[ -/]*[@-~]`, "g"), "");
}
